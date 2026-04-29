const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();

// ================= CONFIG =================
const PORT = 3000;
const SECRET = "clave_secreta";

const ADMINS = ["Mateo", "Jhon", "Joel"];
let PASSWORD = "688369";

// ================= MIDDLEWARE =================
app.use(cors());
app.use(express.json());

// ================= CREAR CARPETA UPLOADS =================
if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads");
}

// ================= MONGO =================
mongoose.connect("mongodb://127.0.0.1:27017/tienda")
.then(()=>console.log("MongoDB conectado 🔥"))
.catch(()=>console.log("Mongo ERROR ❌ (pero el server sigue funcionando)"));

// ================= MODELOS =================
const Producto = mongoose.model("Producto", {
  nombre: String,
  precio: Number,
  stock: Number,
  categoria: String,
  imagen: String,
  descripcion: String
});

const Venta = mongoose.model("Venta", {
  producto: String,
  cantidad: Number,
  total: Number,
  metodo: String,
  fecha: { type: Date, default: Date.now }
});

// ================= MULTER =================
const storage = multer.diskStorage({
  destination: (req,file,cb)=>cb(null,"uploads/"),
  filename: (req,file,cb)=>cb(null,Date.now()+path.extname(file.originalname))
});
const upload = multer({ storage });

app.use("/uploads", express.static("uploads"));

// ================= LOGIN =================
app.post("/login",(req,res)=>{
  const {usuario,password}=req.body;

  if(ADMINS.includes(usuario)&&password===PASSWORD){
    const token=jwt.sign({usuario},SECRET);
    return res.json({token});
  }

  res.status(401).send("Error login");
});

// ================= TOKEN =================
function verificarToken(req,res,next){
  const token=req.headers["authorization"];
  if(!token) return res.status(403).send("No autorizado");

  try{ jwt.verify(token,SECRET); next(); }
  catch{ res.status(401).send("Token inválido"); }
}

// ================= UPLOAD =================
app.post("/upload", upload.single("imagen"), (req,res)=>{
  if(!req.file) return res.status(400).send("No file");
  res.json({ url: "http://127.0.0.1:3000/uploads/"+req.file.filename });
});

// ================= PRODUCTOS =================

// CREAR
app.post("/productos",verificarToken,async(req,res)=>{
  try{
    const nuevo=new Producto(req.body);
    await nuevo.save();
    res.send(nuevo);
  }catch{
    res.status(500).send("Error creando producto");
  }
});

// LISTAR
app.get("/productos",async(req,res)=>{
  try{
    const {categoria}=req.query;
    const filtro=categoria?{categoria}:{};
    const productos=await Producto.find(filtro);
    res.send(productos);
  }catch{
    res.status(500).send("Error productos");
  }
});

// EDITAR
app.put("/productos/:id",verificarToken,async(req,res)=>{
  try{
    const p=await Producto.findByIdAndUpdate(req.params.id,req.body,{new:true});
    res.send(p);
  }catch{
    res.status(500).send("Error editar");
  }
});

// ELIMINAR
app.delete("/productos/:id",verificarToken,async(req,res)=>{
  try{
    await Producto.findByIdAndDelete(req.params.id);
    res.send("Eliminado");
  }catch{
    res.status(500).send("Error eliminar");
  }
});

// ================= VENTAS =================

// REGISTRAR
app.post("/ventas",async(req,res)=>{
  try{
    const {producto,cantidad,total,metodo}=req.body;

    const prod=await Producto.findById(producto);

    if(!prod) return res.send("No existe");
    if(prod.stock < cantidad) return res.send("Sin stock");

    prod.stock -= cantidad;
    await prod.save();

    const venta=new Venta({
      producto: prod.nombre,
      cantidad,
      total,
      metodo
    });

    await venta.save();

    res.send("Venta registrada ✅");

  }catch{
    res.status(500).send("Error venta");
  }
});

// LISTAR
app.get("/ventas",verificarToken,async(req,res)=>{
  const ventas=await Venta.find().sort({fecha:-1});
  res.send(ventas);
});

// EDITAR
app.put("/ventas/:id",verificarToken,async(req,res)=>{
  const v=await Venta.findByIdAndUpdate(req.params.id,req.body,{new:true});
  res.send(v);
});

// ELIMINAR
app.delete("/ventas/:id",verificarToken,async(req,res)=>{
  await Venta.findByIdAndDelete(req.params.id);
  res.send("Eliminada");
});

// ================= TEST =================
app.get("/",(req,res)=>{
  res.send("Servidor funcionando 🚀");
});

// ================= START =================
app.listen(PORT,()=>{
  console.log("Servidor en http://127.0.0.1:"+PORT);
});