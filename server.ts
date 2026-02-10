import express from "express";
import dotenv from "dotenv";
import uploadRoutes from "./routes/upload.ts";
import cors from "cors";

dotenv.config();

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use("/api", uploadRoutes);

try{
  console.log(`📧 Email desde: ${Deno.env.get("EMAIL_FROM") || 'anonymous@mail.com'}`);
  app.listen(port, () => console.log(`Servidor en http://localhost:${port}`));
}catch(e:any){
  console.log("Error:" + e)
}