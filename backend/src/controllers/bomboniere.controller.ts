
import { Request, Response } from "express";
import { randomBytes } from "node:crypto";
import { db } from "../config/database";
import { AuthRequest } from "../middlewares/auth.middleware";

export async function listarProdutos(req: Request, res: Response) {
  try {
    const [rows] = await db.query(
      `SELECT id, nome, descricao, preco, imagem
       FROM produtos_bomboniere
       WHERE ativo = TRUE
       ORDER BY id`
    );

    return res.json({
      success: true,
      produtos: rows,
    });
  } catch (error) {
    console.error("Erro ao listar produtos:", error);

    return res.status(500).json({
      success: false,
      message: "Não foi possível carregar os produtos.",
    });
  }
}

export async function criarPedido(req: AuthRequest, res: Response) {
  const usuarioId = req.user?.id;
  const itens = req.body.itens;

  if (!usuarioId) {
    return res.status(401).json({
      success: false,
      message: "Usuário não autenticado.",
    });
  }

  if (!Array.isArray(itens) || itens.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Adicione pelo menos um produto ao pedido.",
    });
  }

  const quantidades = new Map<number, number>();

  for (const item of itens) {
    const produtoId = Number(item.produtoId);
    const quantidade = Number(item.quantidade);

    if (
      !Number.isInteger(produtoId) ||
      produtoId <= 0 ||
      !Number.isInteger(quantidade) ||
      quantidade <= 0 ||
      quantidade > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Um dos itens do pedido possui dados inválidos.",
      });
    }

    quantidades.set(
      produtoId,
      (quantidades.get(produtoId) || 0) + quantidade
    );
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const ids = Array.from(quantidades.keys());
    const placeholders = ids.map(() => "?").join(",");

    const [produtos]: any = await connection.query(
      `SELECT id, nome, preco
       FROM produtos_bomboniere
       WHERE ativo = TRUE AND id IN (${placeholders})
       FOR UPDATE`,
      ids
    );

    if (produtos.length !== ids.length) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Um ou mais produtos não estão disponíveis.",
      });
    }

    let total = 0;

    const itensCalculados = produtos.map((produto: any) => {
      const quantidade = quantidades.get(Number(produto.id))!;
      const preco = Number(produto.preco);

      total += preco * quantidade;

      return {
        produtoId: Number(produto.id),
        quantidade,
        preco,
      };
    });

    const codigo = `CF-${randomBytes(4).toString("hex").toUpperCase()}`;

    const [pedidoResult]: any = await connection.query(
      `INSERT INTO pedidos_bomboniere
       (codigo, usuario_id, total, status)
       VALUES (?, ?, ?, 'confirmado')`,
      [codigo, usuarioId, total.toFixed(2)]
    );

    const pedidoId = pedidoResult.insertId;

    for (const item of itensCalculados) {
      await connection.query(
        `INSERT INTO itens_pedido_bomboniere
         (pedido_id, produto_id, quantidade, preco_unitario)
         VALUES (?, ?, ?, ?)`,
        [
          pedidoId,
          item.produtoId,
          item.quantidade,
          item.preco.toFixed(2),
        ]
      );
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Pedido realizado com sucesso!",
      pedido: {
        id: pedidoId,
        codigo,
        total: Number(total.toFixed(2)),
        status: "confirmado",
      },
    });
  } catch (error) {
    await connection.rollback();

    console.error("Erro ao criar pedido:", error);

    return res.status(500).json({
      success: false,
      message: "Não foi possível finalizar seu pedido.",
    });
  } finally {
    connection.release();
  }
}
