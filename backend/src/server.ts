
import "dotenv/config";
import express from "express";
import cors from "cors";
import { db } from "./config/database";
import authRoutes from "./routes/auth.routes";
import bomboniereRoutes from "./routes/bomboniere.routes";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(
  cors({
    origin: "http://localhost:3001",
  })
);

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/bomboniere", bomboniereRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "Bem-vindo à API do CineFlow!",
    status: "online",
  });
});

app.get("/api/status", (req, res) => {
  res.json({
    success: true,
    message: "Backend funcionando corretamente!",
  });
});

app.get("/api/db-status", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT DATABASE() AS banco");

    res.json({
      success: true,
      message: "Conexão com MySQL realizada!",
      database: rows,
    });
  } catch (error) {
    console.error("Erro ao conectar com MySQL:", error);

    res.status(500).json({
      success: false,
      message: "Não foi possível conectar ao banco.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`CineFlow API rodando em http://localhost:${PORT}`);
});
