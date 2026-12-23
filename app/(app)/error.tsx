"use client";
export default function E({ reset }: { reset: () => void }) { return <div className="py-10"><h1 className="text-xl">Esta tela falhou ao carregar</h1><p className="text-mid my-3">Seus dados não foram alterados.</p><button className="btn" onClick={reset}>Tentar de novo</button></div>; }
