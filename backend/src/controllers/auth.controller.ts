
import { Request, Response } from "express";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { db } from "../config/database";

interface Usuario extends RowDataPacket {
  id: number;
  nome: string;
  email: string;
  senha: string;
  perfil: "cliente" | "admin";
}

const cadastroSchema = z.object({
  nome: z.string().trim().min(2, "Informe seu nome."),
  email: z.string().trim().email("E-mail inválido."),
  senha: z.string().min(8, "A senha deve ter pelo menos 8 caracteres.")
});

const loginSchema = z.object({
  email: z.string().trim().email("E-mail inválido."),
  senha: z.string().min(1, "Informe sua senha.")
});

function gerarToken(usuario: Usuario) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET não configurado.");
  }

  return jwt.sign(
    {
      id: usuario.id,
      email: usuario.email,
      perfil: usuario.perfil
    },
    secret,
    { expiresIn: "1d" }
  );
}

// CADASTRO
export async function cadastrar(req: Request, res: Response) {
  try {
    const validacao = cadastroSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        success: false,
        message: validacao.error.issues[0].message
      });
    }

    const nome = validacao.data.nome;
    const email = validacao.data.email.toLowerCase();
    const senha = validacao.data.senha;

    const [usuarios] = await db.execute<Usuario[]>(
      "SELECT id FROM usuarios WHERE email = ?",
      [email]
    );

    if (usuarios.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Este e-mail já está cadastrado."
      });
    }

    const senhaHash = await bcrypt.hash(senha, 12);

    const [resultado] = await db.execute<ResultSetHeader>(
      `INSERT INTO usuarios (nome, email, senha, perfil)
       VALUES (?, ?, ?, 'cliente')`,
      [nome, email, senhaHash]
    );

    return res.status(201).json({
      success: true,
      message: "Conta criada com sucesso!",
      usuario: {
        id: resultado.insertId,
        nome,
        email,
        perfil: "cliente"
      }
    });
  } catch (error) {
    console.error("Erro no cadastro:", error);

    return res.status(500).json({
      success: false,
      message: "Erro interno ao criar sua conta."
    });
  }
}

// LOGIN
export async function login(req: Request, res: Response) {
  try {
    const validacao = loginSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        success: false,
        message: validacao.error.issues[0].message
      });
    }

    const email = validacao.data.email.toLowerCase();
    const senha = validacao.data.senha;

    const [usuarios] = await db.execute<Usuario[]>(
      "SELECT id, nome, email, senha, perfil FROM usuarios WHERE email = ?",
      [email]
    );

    if (usuarios.length === 0) {
      return res.status(401).json({
        success: false,
        message: "E-mail ou senha incorretos."
      });
    }

    const usuario = usuarios[0];

    const senhaCorreta = await bcrypt.compare(
      senha,
      usuario.senha
    );

    if (!senhaCorreta) {
      return res.status(401).json({
        success: false,
        message: "E-mail ou senha incorretos."
      });
    }

    const token = gerarToken(usuario);

    return res.status(200).json({
      success: true,
      message: "Login realizado com sucesso!",
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        perfil: usuario.perfil
      }
    });
  } catch (error) {
    console.error("Erro no login:", error);

    return res.status(500).json({
      success: false,
      message: "Erro interno ao realizar login."
    });
  }
}
