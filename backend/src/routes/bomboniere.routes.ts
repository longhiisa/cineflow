
import { Router } from "express";
import {
  listarProdutos,
  criarPedido,
} from "../controllers/bomboniere.controller";
import { autenticar } from "../middlewares/auth.middleware";

const router = Router();

router.get("/produtos", listarProdutos);
router.post("/pedidos", autenticar, criarPedido);

export default router;
