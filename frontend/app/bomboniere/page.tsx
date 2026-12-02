
"use client";

import { useEffect, useMemo, useState } from "react";
import { PageLayout } from "@/components/PageLayout";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface Snack {
  id: number;
  nome: string;
  descricao: string;
  preco: number | string;
  imagem: string | null;
}

interface Pedido {
  id: number;
  codigo: string;
  total: number;
  status: string;
}

const EMOJIS: Record<string, string> = {
  "Combo Clássico": "🍿",
  "Combo Casal": "🥤",
  "Pipoca Caramelo": "🍿",
  "Nachos com Queijo": "🧀",
};

export default function ConcessionsPage() {
  const [products, setProducts] = useState<Snack[]>([]);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [pedido, setPedido] = useState<Pedido | null>(null);

  useEffect(() => {
    async function carregarProdutos() {
      try {
        const response = await fetch(`${API_URL}/api/bomboniere/produtos`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Erro ao carregar produtos.");
        }

        setProducts(data.produtos);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar os produtos."
        );
      } finally {
        setLoadingProducts(false);
      }
    }

    carregarProdutos();
  }, []);

  const itemCount = Object.values(quantities).reduce(
    (sum, quantity) => sum + quantity,
    0
  );

  const cartItems = useMemo(
    () =>
      products.filter((product) => (quantities[product.id] || 0) > 0),
    [products, quantities]
  );

  const total = cartItems.reduce(
    (sum, product) =>
      sum + Number(product.preco) * quantities[product.id],
    0
  );

  function updateQuantity(id: number, change: number) {
    setPedido(null);
    setError("");

    setQuantities((current) => ({
      ...current,
      [id]: Math.max(0, (current[id] || 0) + change),
    }));
  }

  async function finalizarPedido() {
    setError("");

    const token = sessionStorage.getItem("cineflow_token");

    if (!token) {
      setError("Você precisa entrar na sua conta para finalizar o pedido.");
      return;
    }

    if (itemCount === 0) {
      setError("Adicione produtos ao carrinho antes de continuar.");
      return;
    }

    setSending(true);

    try {
      const response = await fetch(`${API_URL}/api/bomboniere/pedidos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          itens: cartItems.map((product) => ({
            produtoId: product.id,
            quantidade: quantities[product.id],
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Não foi possível realizar o pedido.");
      }

      setPedido(data.pedido);
      setQuantities({});
      setCartOpen(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocorreu um erro ao finalizar o pedido."
      );
    } finally {
      setSending(false);
    }
  }

  async function copiarCodigo() {
    if (!pedido) return;

    try {
      await navigator.clipboard.writeText(pedido.codigo);
    } catch {
      setError("Não foi possível copiar o código automaticamente.");
    }
  }

  return (
    <PageLayout>
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-red-500">
              Sua sessão mais completa
            </span>

            <h1 className="mt-2 text-4xl font-black sm:text-5xl">
              Bomboniere
            </h1>

            <p className="mt-3 text-zinc-400">
              Monte seu pedido e retire no balcão antes da sessão.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex items-center gap-3 rounded-full border border-white/15 bg-zinc-900 px-5 py-3 font-semibold transition hover:border-red-500"
          >
            <span className="text-xl">🛒</span>
            Carrinho
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-1 text-xs">
              {itemCount}
            </span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200"
          >
            {error}
          </div>
        )}

        {loadingProducts ? (
          <p className="py-12 text-center text-zinc-400">
            Carregando produtos...
          </p>
        ) : products.length === 0 ? (
          <p className="py-12 text-center text-zinc-400">
            Nenhum produto disponível no momento.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {products.map((snack) => (
              <article
                key={snack.id}
                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-zinc-900/70 p-4 transition hover:border-white/20 sm:p-5"
              >
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-zinc-950 text-3xl">
                  {EMOJIS[snack.nome] || "🍿"}
                </span>

                <div className="min-w-0 flex-1">
                  <h2 className="font-bold">{snack.nome}</h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    {snack.descricao}
                  </p>
                  <p className="mt-2 font-bold text-red-400">
                    R$ {Number(snack.preco).toFixed(2)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Remover ${snack.nome}`}
                    onClick={() => updateQuantity(snack.id, -1)}
                    disabled={!quantities[snack.id]}
                    className="h-9 w-9 rounded-full border border-white/15 text-lg transition hover:border-red-500 disabled:opacity-30"
                  >
                    −
                  </button>

                  <span className="w-5 text-center">
                    {quantities[snack.id] || 0}
                  </span>

                  <button
                    type="button"
                    aria-label={`Adicionar ${snack.nome}`}
                    onClick={() => updateQuantity(snack.id, 1)}
                    className="h-9 w-9 rounded-full bg-red-600 text-lg transition hover:bg-red-500"
                  >
                    +
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-900 p-5">
          <p className="text-zinc-300">
            {itemCount} {itemCount === 1 ? "item" : "itens"} ·{" "}
            <strong className="text-white">
              R$ {total.toFixed(2)}
            </strong>
          </p>

          <button
            type="button"
            disabled={!itemCount}
            onClick={() => setCartOpen(true)}
            className="rounded-full bg-red-600 px-6 py-3 text-sm font-bold transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Abrir carrinho
          </button>
        </div>
      </div>

      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70">
          <button
            type="button"
            aria-label="Fechar carrinho"
            onClick={() => setCartOpen(false)}
            className="absolute inset-0 cursor-default"
          />

          <aside className="relative flex h-full w-full max-w-md flex-col border-l border-white/10 bg-zinc-950 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black">Seu carrinho</h2>
                <p className="mt-1 text-sm text-zinc-400">
                  {itemCount} {itemCount === 1 ? "item" : "itens"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="text-2xl text-zinc-400 hover:text-white"
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            <div className="mt-6 flex-1 space-y-3 overflow-y-auto">
              {cartItems.length === 0 ? (
                <p className="py-10 text-center text-zinc-500">
                  Seu carrinho está vazio.
                </p>
              ) : (
                cartItems.map((product) => (
                  <div
                    key={product.id}
                    className="rounded-xl border border-white/10 bg-zinc-900 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-950 text-2xl">
                        {EMOJIS[product.nome] || "🍿"}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="font-bold">{product.nome}</p>
                        <p className="text-sm text-zinc-400">
                          R$ {Number(product.preco).toFixed(2)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setQuantities((current) => ({
                            ...current,
                            [product.id]: 0,
                          }))
                        }
                        className="text-xs text-zinc-500 hover:text-red-400"
                      >
                        Remover
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, -1)}
                          className="h-8 w-8 rounded-full border border-white/15"
                        >
                          −
                        </button>

                        <span>{quantities[product.id]}</span>

                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, 1)}
                          className="h-8 w-8 rounded-full bg-red-600"
                        >
                          +
                        </button>
                      </div>

                      <strong>
                        R${" "}
                        {(
                          Number(product.preco) * quantities[product.id]
                        ).toFixed(2)}
                      </strong>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-white/10 pt-5">
              <div className="flex justify-between text-sm text-zinc-400">
                <span>Subtotal</span>
                <span>R$ {total.toFixed(2)}</span>
              </div>

              <div className="mt-3 flex justify-between text-lg font-black">
                <span>Total</span>
                <span className="text-red-500">
                  R$ {total.toFixed(2)}
                </span>
              </div>

              <button
                type="button"
                disabled={!itemCount || sending}
                onClick={finalizarPedido}
                className="mt-6 w-full rounded-full bg-red-600 px-6 py-4 font-bold transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {sending ? "Finalizando..." : "Finalizar pedido"}
              </button>

              <p className="mt-3 text-center text-xs text-zinc-500">
                Retire seu pedido no balcão antes da sessão.
              </p>
            </div>
          </aside>
        </div>
      )}

      {pedido && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-zinc-900 p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-3xl text-white">
              ✓
            </div>

            <h2 className="mt-5 text-2xl font-black">
              Pedido realizado com sucesso!
            </h2>

            <p className="mt-2 text-sm text-zinc-400">
              Retire seu pedido no balcão antes da sessão.
            </p>

            <div className="mt-6 rounded-2xl border border-white/15 bg-zinc-950 p-5">
              <p className="text-sm text-zinc-400">Código do pedido</p>

              <p className="mt-2 break-all text-2xl font-black text-emerald-400">
                {pedido.codigo}
              </p>

              <button
                type="button"
                onClick={copiarCodigo}
                className="mt-3 text-sm font-semibold text-zinc-300 hover:text-white"
              >
                Copiar código
              </button>
            </div>

            <p className="mt-4 text-zinc-400">
              Total:{" "}
              <strong className="text-white">
                R$ {Number(pedido.total).toFixed(2)}
              </strong>
            </p>

            <button
              type="button"
              onClick={() => setPedido(null)}
              className="mt-6 w-full rounded-full bg-red-600 px-6 py-3 font-bold transition hover:bg-red-500"
            >
              Voltar para a Bomboniere
            </button>
          </div>
        </div>
      )}
    </PageLayout>
  );
}
