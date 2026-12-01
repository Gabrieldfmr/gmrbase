import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Building2, CalendarDays, Check, ClipboardPlus, Copy, Download, HardHat, Pencil, Sheet, Trash2, Users, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { agruparPorObra, brl, funcionariosSemDias, obrasIncompletas, diasComPagamento, filtrarPorDia, totalPagamento } from "@/lib/pagamentos";
import { LogoMR } from "@/components/LogoMR";
import { entregarPDF, gerarPlanilhaPDF } from "@/lib/planilha-pdf";
import { EditarDiarias } from "@/components/EditarDiarias";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MR Pagamentos de Obras" },
      { name: "description", content: "Registre e faça os pagamentos dos funcionários das obras." },
      { property: "og:title", content: "MR Pagamentos de Obras" },
      { property: "og:description", content: "Registre e faça os pagamentos dos funcionários das obras." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

type Tela = "inicio" | "registrar" | "avulso" | "pagar" | "obra" | "funcionarios" | "planilha";

function Index() {
  const [tela, setTela] = useState<Tela>("inicio");
  return (
    <div className={`mx-auto min-h-screen bg-background ${tela === "planilha" ? "max-w-6xl" : "max-w-md"}`}>
      <header className="flex items-center gap-3 bg-secondary px-4 py-4 text-secondary-foreground">
        {tela !== "inicio" && (
          <button aria-label="Voltar" onClick={() => setTela("inicio")} className="rounded-md p-1">
            <ArrowLeft className="h-6 w-6" />
          </button>
        )}
        <HardHat className="h-7 w-7 text-primary" />
        <div>
          <p className="text-lg font-bold leading-tight">MR Materiais</p>
          <p className="text-xs opacity-75">Pagamentos de obras</p>
        </div>
      </header>
      <main className="p-4">
        {tela === "inicio" && <Inicio onIr={setTela} />}
        {tela === "registrar" && <RegistrarDias onAvulso={() => setTela("avulso")} onNovaObra={() => setTela("obra")} />}
        {tela === "avulso" && <Registrar onNovaObra={() => setTela("obra")} />}
        {tela === "obra" && <NovaObra onPronto={() => setTela("registrar")} />}
        {tela === "pagar" && <Pagar />}
        {tela === "funcionarios" && <Funcionarios />}
        {tela === "planilha" && <Planilha />}
      </main>
    </div>
  );
}

function Inicio({ onIr }: { onIr: (t: Tela) => void }) {
  return (
    <div className="space-y-4 pt-6">
      <h1 className="text-center text-2xl font-bold">O que você quer fazer?</h1>
      <AvisoIncompletas />
      <button
        onClick={() => onIr("registrar")}
        className="flex w-full items-center gap-4 rounded-xl bg-card p-6 text-left shadow-md ring-1 ring-border"
      >
        <ClipboardPlus className="h-10 w-10 shrink-0 text-primary" />
        <span className="text-xl font-semibold">Registrar novo pagamento</span>
      </button>
      <button
        onClick={() => onIr("pagar")}
        className="flex w-full items-center gap-4 rounded-xl bg-primary p-6 text-left text-primary-foreground shadow-md"
      >
        <Wallet className="h-10 w-10 shrink-0" />
        <span className="text-xl font-semibold">Fazer pagamento</span>
      </button>
      <button
        onClick={() => onIr("planilha")}
        className="flex w-full items-center justify-center gap-2 py-3 text-muted-foreground"
      >
        <Sheet className="h-5 w-5" /> Planilha de pagamentos
      </button>
      <button
        onClick={() => onIr("funcionarios")}
        className="flex w-full items-center justify-center gap-2 py-3 text-muted-foreground"
      >
        <Users className="h-5 w-5" /> Funcionários
      </button>
      <button
        onClick={() => onIr("obra")}
        className="flex w-full items-center justify-center gap-2 py-3 text-muted-foreground"
      >
        <Building2 className="h-5 w-5" /> Cadastrar obra
      </button>
    </div>
  );
}

function useObras() {
  return useQuery({
    queryKey: ["obras"],
    queryFn: async () => {
      const { data, error } = await supabase.from("obras").select("*").order("nome");
      if (error) throw error;
      return data;
    },
  });
}

const obraSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome da obra").max(100),
  endereco: z.string().trim().min(1, "Informe o endereço").max(200),
});

function NovaObra({ onPronto }: { onPronto: () => void }) {
  const qc = useQueryClient();
  const [nome, setNome] = useState("");
  const [endereco, setEndereco] = useState("");
  const salvar = useMutation({
    mutationFn: async () => {
      const v = obraSchema.parse({ nome, endereco });
      const { error } = await supabase.from("obras").insert(v);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["obras"] });
      toast.success("Obra cadastrada");
      onPronto();
    },
    onError: (e) => toast.error(e instanceof z.ZodError ? (e.issues[0]?.message ?? "Erro") : "Não foi possível salvar"),
  });
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); salvar.mutate(); }}>
      <h1 className="text-xl font-bold">Nova obra</h1>
      <Campo label="Nome da obra" value={nome} onChange={setNome} />
      <Campo label="Endereço" value={endereco} onChange={setEndereco} />
      <Button type="submit" size="lg" className="w-full" disabled={salvar.isPending}>Salvar obra</Button>
    </form>
  );
}

function Campo({ label, value, onChange, type = "text", inputMode }: {
  label: string; value: string; onChange: (v: string) => void; type?: string;
  inputMode?: "numeric" | "decimal" | "tel";
}) {
  const id = label.toLowerCase().replace(/\W+/g, "-");
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} inputMode={inputMode} value={value} onChange={(e) => onChange(e.target.value)} className={`h-12 ${label === "Qtd. de diárias" || label === "Quantos dias trabalhados?" ? "text-2xl font-bold md:text-2xl" : "text-base"}`} />
    </div>
  );
}

const num = (s: string) => Number(s.replace(",", ".")) || 0;
const pagSchema = z.object({
  obra_id: z.string().uuid("Escolha a obra"),
  nome: z.string().trim().min(3, "Informe o nome completo").max(120),
  telefone: z.string().trim().max(20),
  cpf: z.string().trim().max(14),
  chave_pix: z.string().trim().min(1, "Informe a chave PIX").max(120),
  banco: z.string().trim().max(60),
  diarias: z.number().positive("Informe a quantidade de diárias"),
  valor_diaria: z.number().positive("Informe o valor da diária"),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data"),
});
const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const dataBR = (iso: string) => iso.split("-").reverse().join("/");

function Registrar({ onNovaObra }: { onNovaObra: () => void }) {
  const qc = useQueryClient();
  const obras = useObras();
  const vazio = { obra_id: "", nome: "", telefone: "", cpf: "", chave_pix: "", banco: "", diarias: "", valor_diaria: "", data: hoje() };
  const [f, setF] = useState(vazio);
  const [funcId, setFuncId] = useState("");
  const funcs = useQuery({
    queryKey: ["funcionarios"],
    queryFn: async () => {
      const { data, error } = await supabase.from("funcionarios").select("*").order("nome");
      if (error) throw error;
      return data;
    },
  });
  const escolher = (id: string) => {
    setFuncId(id);
    const fu = funcs.data?.find((x) => x.id === id);
    if (fu)
      setF((p) => ({ ...p, obra_id: fu.obra_id ?? p.obra_id, nome: fu.nome, telefone: fu.telefone, cpf: fu.cpf, chave_pix: fu.chave_pix, banco: fu.banco,
        valor_diaria: fu.valor_diaria ? String(fu.valor_diaria).replace(".", ",") : "" }));
    else setF((p) => ({ ...vazio, obra_id: p.obra_id, data: p.data }));
  };
  const set = (k: keyof typeof vazio) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const total = totalPagamento(num(f.diarias), num(f.valor_diaria));
  const salvar = useMutation({
    mutationFn: async () => {
      const v = pagSchema.parse({ ...f, diarias: num(f.diarias), valor_diaria: num(f.valor_diaria) });
      const dados = { nome: v.nome, telefone: v.telefone, cpf: v.cpf, chave_pix: v.chave_pix, banco: v.banco, valor_diaria: v.valor_diaria, obra_id: v.obra_id };
      let funcionario_id = funcId;
      if (funcionario_id) {
        const { error } = await supabase.from("funcionarios").update(dados).eq("id", funcionario_id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("funcionarios").insert(dados).select("id").single();
        if (error) throw error;
        funcionario_id = data.id;
      }
      const { error } = await supabase.from("pagamentos").insert({ ...v, funcionario_id });
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["pagamentos"] });
      void qc.invalidateQueries({ queryKey: ["funcionarios"] });
      toast.success("Pagamento registrado");
      setFuncId("");
      setF({ ...vazio, obra_id: f.obra_id, data: f.data });
    },
    onError: (e) => toast.error(e instanceof z.ZodError ? (e.issues[0]?.message ?? "Erro") : "Não foi possível salvar"),
  });
  if (obras.data && obras.data.length === 0)
    return (
      <div className="space-y-4 pt-6 text-center">
        <p>Cadastre uma obra primeiro.</p>
        <Button size="lg" onClick={onNovaObra}>Cadastrar obra</Button>
      </div>
    );
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); salvar.mutate(); }}>
      <h1 className="text-xl font-bold">Registrar novo pagamento</h1>
      <div className="space-y-1">
        <Label htmlFor="obra">Obra</Label>
        <select id="obra" value={f.obra_id} onChange={(e) => set("obra_id")(e.target.value)}
          className="h-12 w-full rounded-md border border-input bg-card px-3 text-base">
          <option value="">Escolha a obra…</option>
          {obras.data?.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
        </select>
        <button type="button" onClick={onNovaObra} className="text-sm text-primary">+ Nova obra</button>
      </div>
      <div className="space-y-1">
        <Label htmlFor="funcionario">Funcionário</Label>
        <select id="funcionario" value={funcId} onChange={(e) => escolher(e.target.value)}
          className="h-12 w-full rounded-md border border-input bg-card px-3 text-base">
          <option value="">+ Novo funcionário</option>
          {funcs.data?.map((fu) => <option key={fu.id} value={fu.id}>{fu.nome}</option>)}
        </select>
      </div>
      <Campo label="Nome completo" value={f.nome} onChange={set("nome")} />
      <Campo label="Telefone" value={f.telefone} onChange={set("telefone")} type="tel" inputMode="tel" />
      <Campo label="CPF" value={f.cpf} onChange={set("cpf")} inputMode="numeric" />
      <Campo label="Chave PIX" value={f.chave_pix} onChange={set("chave_pix")} />
      <Campo label="Banco recebedor" value={f.banco} onChange={set("banco")} />
      <Campo label="Data do pagamento" value={f.data} onChange={set("data")} type="date" />
      <div className="grid grid-cols-2 gap-3">
        <Campo label="Qtd. de diárias" value={f.diarias} onChange={set("diarias")} inputMode="decimal" />
        <Campo label="Valor da diária" value={f.valor_diaria} onChange={set("valor_diaria")} inputMode="decimal" />
      </div>
      <div className="flex items-center justify-between rounded-xl bg-accent p-4 text-accent-foreground">
        <span className="font-medium">Total</span>
        <span className="text-2xl font-bold" data-testid="total">{brl(total)}</span>
      </div>
      <Button type="submit" size="lg" className="h-14 w-full text-lg" disabled={salvar.isPending}>Salvar pagamento</Button>
    </form>
  );
}

function useFuncionarios() {
  return useQuery({
    queryKey: ["funcionarios"],
    queryFn: async () => {
      const { data, error } = await supabase.from("funcionarios").select("*").order("nome");
      if (error) throw error;
      return data;
    },
  });
}

function usePagamentosDias() {
  return useQuery({
    queryKey: ["pagamentos", "dias"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pagamentos").select("funcionario_id, obra_id, data");
      if (error) throw error;
      return data;
    },
    refetchInterval: 15000,
  });
}

function AvisoIncompletas() {
  const obras = useObras();
  const funcs = useFuncionarios();
  const pags = usePagamentosDias();
  if (!obras.data || !funcs.data || !pags.data) return null;
  const inc = obrasIncompletas(funcs.data, pags.data);
  if (!inc.length) return null;
  return (
    <div role="alert" className="space-y-1 rounded-xl border-2 border-destructive bg-destructive/10 p-4 text-sm">
      {inc.map((o) => (
        <p key={o.obraId}>
          <strong>{obras.data.find((x) => x.id === o.obraId)?.nome ?? "Obra"}</strong>: pagamento incompleto em {dataBR(o.data)} — falta(m) {o.faltam} funcionário(s).
        </p>
      ))}
    </div>
  );
}

function RegistrarDias({ onAvulso, onNovaObra }: { onAvulso: () => void; onNovaObra: () => void }) {
  const qc = useQueryClient();
  const obras = useObras();
  const funcs = useFuncionarios();
  const pags = usePagamentosDias();
  const [data, setData] = useState(hoje());
  const [obraId, setObraId] = useState("");
  const [iniciado, setIniciado] = useState(false);
  const [pulados, setPulados] = useState<string[]>([]);
  const [dias, setDias] = useState("");
  const [conferindo, setConferindo] = useState(false);
  const registrados = useQuery({
    queryKey: ["pagamentos", "todos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pagamentos").select("*, obras(nome)")
        .order("data", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    refetchInterval: 15000,
  });
  const paraConferir = (registrados.data ?? []).filter((p) => p.obra_id === obraId && p.data === data);
  const conferir = obraId && paraConferir.length > 0 ? (
    <Button type="button" variant="outline" className="w-full" onClick={() => setConferindo(true)}>
      <Pencil className="h-4 w-4" /> Conferir diárias ({paraConferir.length})
    </Button>
  ) : null;
  const faltando = funcs.data && pags.data && obraId ? funcionariosSemDias(funcs.data, pags.data, obraId, data) : [];
  const fila = faltando.filter((f) => !pulados.includes(f.id));
  const atual = fila[0];
  const salvar = useMutation({
    mutationFn: async () => {
      if (!atual) return;
      const d = num(dias);
      if (d <= 0) throw new Error("Informe os dias trabalhados");
      const { error } = await supabase.from("pagamentos").insert({
        obra_id: obraId, funcionario_id: atual.id, nome: atual.nome, telefone: atual.telefone, cpf: atual.cpf,
        chave_pix: atual.chave_pix, banco: atual.banco, valor_diaria: atual.valor_diaria, diarias: d, data,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      setDias("");
      await qc.invalidateQueries({ queryKey: ["pagamentos"] });
      toast.success("Dias registrados");
    },
    onError: (e) => toast.error(e instanceof Error && e.message.startsWith("Informe") ? e.message : "Não foi possível salvar"),
  });
  if (conferindo) {
    const obraNome = obras.data?.find((o) => o.id === obraId)?.nome ?? "";
    const total = paraConferir.reduce((s, p) => s + totalPagamento(p.diarias, p.valor_diaria), 0);
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Conferir diárias</h1>
        <p className="font-semibold text-primary">{obraNome} · {dataBR(data)}</p>
        {registrados.isError && <p role="alert" className="text-destructive">Não foi possível carregar os pagamentos.</p>}
        <div className="divide-y divide-border">
          {paraConferir.map((p) => (
            <div key={p.id} className="space-y-2 py-4">
              <p className="break-words font-semibold">{p.nome}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span><strong className="text-xl font-bold">{p.diarias} diária(s)</strong> × {brl(p.valor_diaria)}</span>
                <strong>{brl(totalPagamento(p.diarias, p.valor_diaria))}</strong>
              </div>
              <EditarDiarias pagamento={p} />
            </div>
          ))}
        </div>
        <p className="flex justify-between gap-2 font-bold"><span>Total da obra</span><span>{brl(total)}</span></p>
        <Button className="w-full" onClick={() => setConferindo(false)}><Check className="h-4 w-4" /> Concluir conferência</Button>
      </div>
    );
  }
  if (obras.data && obras.data.length === 0)
    return (
      <div className="space-y-4 pt-6 text-center">
        <p>Cadastre uma obra primeiro.</p>
        <Button size="lg" onClick={onNovaObra}>Cadastrar obra</Button>
      </div>
    );
  if (!iniciado)
    return (
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!obraId) { toast.error("Escolha a obra"); return; } setPulados([]); setIniciado(true); }}>
        <h1 className="text-xl font-bold">Registrar novo pagamento</h1>
        <AvisoIncompletas />
        <Campo label="Data do pagamento" value={data} onChange={setData} type="date" />
        <div className="space-y-1">
          <Label htmlFor="obra-dias">Obra</Label>
          <select id="obra-dias" value={obraId} onChange={(e) => setObraId(e.target.value)}
            className="h-12 w-full rounded-md border border-input bg-card px-3 text-base">
            <option value="">Escolha a obra…</option>
            {obras.data?.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
        </div>
        <Button type="submit" size="lg" className="h-14 w-full text-lg">Começar</Button>
        {conferir}
        <button type="button" onClick={onAvulso} className="w-full py-2 text-sm text-primary">+ Pagamento avulso / novo funcionário</button>
      </form>
    );
  const obraNome = obras.data?.find((o) => o.id === obraId)?.nome ?? "";
  if (!atual)
    return (
      <div className="space-y-4 pt-4 text-center">
        <h1 className="text-xl font-bold">{obraNome} · {dataBR(data)}</h1>
        {faltando.length === 0 ? (
          <p className="rounded-xl bg-success/15 p-4 font-semibold">Todos os funcionários desta obra foram registrados.</p>
        ) : (
          <p role="alert" className="rounded-xl border-2 border-destructive bg-destructive/10 p-4 font-semibold">
            Pagamento incompleto: falta(m) {faltando.length} funcionário(s) para informar os dias depois.
          </p>
        )}
        {faltando.length > 0 && <Button variant="outline" className="w-full" onClick={() => setPulados([])}>Informar os que faltam agora</Button>}
        {conferir}
        <Button className="w-full" onClick={() => setIniciado(false)}>Concluir</Button>
      </div>
    );
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); salvar.mutate(); }}>
      <p className="text-sm text-muted-foreground">{obraNome} · {dataBR(data)} · faltam {fila.length}</p>
      <div className="rounded-xl bg-card p-5 shadow-md ring-1 ring-border">
        <p className="text-2xl font-bold">{atual.nome}</p>
        <p className="text-sm text-muted-foreground">Diária: {brl(atual.valor_diaria)}</p>
      </div>
      <Campo label="Quantos dias trabalhados?" value={dias} onChange={setDias} inputMode="decimal" />
      <div className="flex items-center justify-between rounded-xl bg-accent p-4 text-accent-foreground">
        <span className="font-medium">Total</span>
        <span className="text-2xl font-bold">{brl(totalPagamento(num(dias), atual.valor_diaria))}</span>
      </div>
      <Button type="submit" size="lg" className="h-14 w-full text-lg" disabled={salvar.isPending}>Salvar e próximo</Button>
      <Button type="button" variant="outline" className="w-full" onClick={() => { setDias(""); setPulados((p) => [...p, atual.id]); }}>
        Informar depois
      </Button>
      {conferir}
    </form>
  );
}

function Pagar() {
  const qc = useQueryClient();
  const obras = useObras();
  const [obraId, setObraId] = useState("");
  const pend = useQuery({
    queryKey: ["pagamentos", "pendentes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pagamentos").select("*, obras(nome)").eq("pago", false).order("data").order("created_at");
      if (error) throw error;
      return data;
    },
    refetchInterval: 15000,
  });
  const [confirmado, setConfirmado] = useState<string | null>(null);
  const confirmar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("pagamentos").update({ pago: true, pago_em: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onMutate: (id) => setConfirmado(id),
    onSuccess: () => {
      setTimeout(() => {
        setConfirmado(null);
        void qc.invalidateQueries({ queryKey: ["pagamentos"] });
      }, 700);
    },
    onError: () => { setConfirmado(null); toast.error("Não foi possível confirmar"); },
  });
  const lista = (pend.data ?? []).filter((p) => !obraId || p.obra_id === obraId);
  const atual = lista[0];
  const restante = lista.reduce((s, p) => s + totalPagamento(p.diarias, p.valor_diaria), 0);

  const copiar = async (chave: string) => {
    try { await navigator.clipboard.writeText(chave); toast.success("Chave PIX copiada"); }
    catch { toast.error("Não foi possível copiar"); }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Fazer pagamento</h1>
      <select aria-label="Filtrar por obra" value={obraId} onChange={(e) => setObraId(e.target.value)}
        className="h-12 w-full rounded-md border border-input bg-card px-3 text-base">
        <option value="">Todas as obras</option>
        {obras.data?.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
      </select>
      {pend.isLoading ? <p className="text-muted-foreground">Carregando…</p> : !atual ? (
        <div className="rounded-xl bg-card p-8 text-center shadow-sm ring-1 ring-border">
          <Check className="mx-auto h-12 w-12 text-success" />
          <p className="mt-2 text-lg font-semibold">Nenhum pagamento pendente</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {lista.length} pendente(s) · faltam {brl(restante)}
          </p>
          <div className="space-y-3 rounded-xl bg-card p-5 shadow-md ring-1 ring-border">
            <p className="text-xs font-medium uppercase text-primary">{atual.obras?.nome}</p>
            <p className="text-xl font-bold">{atual.nome}</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Info k="Telefone" v={atual.telefone} />
              <Info k="CPF" v={atual.cpf} />
              <Info k="Banco" v={atual.banco} />
              <Info k="Diárias" v={`${atual.diarias} × ${brl(atual.valor_diaria)}`} />
              <Info k="Data" v={dataBR(atual.data)} />
            </div>
            <EditarDiarias pagamento={atual} />
            <div className="rounded-lg bg-muted p-3">
              <p className="text-xs text-muted-foreground">Chave PIX</p>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <p className="truncate font-mono text-base">{atual.chave_pix}</p>
                <Button size="sm" variant="outline" onClick={() => void copiar(atual.chave_pix)}>
                  <Copy className="h-4 w-4" /> Copiar
                </Button>
              </div>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-muted-foreground">Total a pagar</span>
              <span className="text-3xl font-bold">{brl(totalPagamento(atual.diarias, atual.valor_diaria))}</span>
            </div>
            <button
              onClick={() => confirmar.mutate(atual.id)}
              disabled={confirmar.isPending}
              className={`flex h-16 w-full items-center justify-center gap-2 rounded-xl text-lg font-bold transition-colors ${confirmado === atual.id ? "bg-success text-success-foreground" : "bg-secondary text-secondary-foreground"}`}
            >
              <Check className="h-6 w-6" /> {confirmado === atual.id ? "Pago!" : "Confirmar pagamento"}
            </button>
          </div>
          {lista.length > 1 && <p className="text-center text-sm text-muted-foreground">Próximo: {lista[1]?.nome}</p>}
        </>
      )}
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{k}</p>
      <p className={k === "Diárias" ? "break-words text-xl font-bold" : "truncate"}>{v || "—"}</p>
    </div>
  );
}

const funcSchema = z.object({
  nome: z.string().trim().min(3, "Informe o nome completo").max(120),
  telefone: z.string().trim().max(20),
  cpf: z.string().trim().max(14),
  chave_pix: z.string().trim().min(1, "Informe a chave PIX").max(120),
  banco: z.string().trim().max(60),
  valor_diaria: z.number().min(0),
  obra_id: z.string().uuid().nullable(),
});

function Funcionarios() {
  const qc = useQueryClient();
  const funcs = useQuery({
    queryKey: ["funcionarios"],
    queryFn: async () => {
      const { data, error } = await supabase.from("funcionarios").select("*").order("nome");
      if (error) throw error;
      return data;
    },
  });
  const [editId, setEditId] = useState<string | null>(null);
  const obras = useObras();
  const vazio = { nome: "", telefone: "", cpf: "", chave_pix: "", banco: "", valor_diaria: "", obra_id: "" };
  const [f, setF] = useState(vazio);
  const set = (k: keyof typeof vazio) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const nomeObra = (id: string | null) => obras.data?.find((o) => o.id === id)?.nome;
  const salvar = useMutation({
    mutationFn: async () => {
      const v = funcSchema.parse({ ...f, valor_diaria: num(f.valor_diaria), obra_id: f.obra_id || null });
      const { error } = await supabase.from("funcionarios").update(v).eq("id", editId ?? "");
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["funcionarios"] });
      toast.success("Funcionário atualizado");
      setEditId(null);
    },
    onError: (e) => toast.error(e instanceof z.ZodError ? (e.issues[0]?.message ?? "Erro") : "Não foi possível salvar"),
  });

  if (editId)
    return (
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); salvar.mutate(); }}>
        <h1 className="text-xl font-bold">Editar funcionário</h1>
        <Campo label="Nome completo" value={f.nome} onChange={set("nome")} />
        <div className="space-y-1">
          <Label htmlFor="obra-func">Obra</Label>
          <select id="obra-func" value={f.obra_id} onChange={(e) => set("obra_id")(e.target.value)}
            className="h-12 w-full rounded-md border border-input bg-card px-3 text-base">
            <option value="">Sem obra</option>
            {obras.data?.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
        </div>
        <Campo label="Telefone" value={f.telefone} onChange={set("telefone")} type="tel" inputMode="tel" />
        <Campo label="CPF" value={f.cpf} onChange={set("cpf")} inputMode="numeric" />
        <Campo label="Chave PIX" value={f.chave_pix} onChange={set("chave_pix")} />
        <Campo label="Banco recebedor" value={f.banco} onChange={set("banco")} />
        <Campo label="Valor da diária" value={f.valor_diaria} onChange={set("valor_diaria")} inputMode="decimal" />
        <Button type="submit" size="lg" className="h-14 w-full text-lg" disabled={salvar.isPending}>Salvar alterações</Button>
        <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => setEditId(null)}>Cancelar</Button>
      </form>
    );

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-bold">Funcionários</h1>
      {funcs.data?.length === 0 && <p className="text-muted-foreground">Nenhum funcionário cadastrado ainda.</p>}
      {funcs.data?.map((fu) => (
        <div key={fu.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl bg-card p-4 shadow-sm ring-1 ring-border">
          <div className="min-w-0">
            <p className="truncate font-semibold">{fu.nome}</p>
            <p className="truncate text-xs font-medium uppercase text-primary">{nomeObra(fu.obra_id) ?? "Sem obra"}</p>
            <p className="truncate text-sm text-muted-foreground">PIX: {fu.chave_pix || "—"} · {brl(fu.valor_diaria)}/dia</p>
          </div>
          <Button variant="outline" size="sm" aria-label={`Editar ${fu.nome}`} onClick={() => {
            setEditId(fu.id);
            setF({ obra_id: fu.obra_id ?? "", nome: fu.nome, telefone: fu.telefone, cpf: fu.cpf, chave_pix: fu.chave_pix, banco: fu.banco,
              valor_diaria: fu.valor_diaria ? String(fu.valor_diaria).replace(".", ",") : "" });
          }}>
            <Pencil className="h-4 w-4" /> Editar
          </Button>
        </div>
      ))}
    </div>
  );
}

function Planilha() {
  const qc = useQueryClient();
  const obras = useObras();
  const [obraId, setObraId] = useState("");
  const [modo, setModo] = useState<"tudo" | "dia">("tudo");
  const [dia, setDia] = useState("");
  const pags = useQuery({
    queryKey: ["pagamentos", "todos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pagamentos").select("*, obras(nome)")
        .order("data", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const apagar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("pagamentos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["pagamentos"] });
      toast.success("Pagamento apagado");
    },
    onError: () => toast.error("Não foi possível apagar"),
  });
  const porObra = (pags.data ?? []).filter((p) => !obraId || p.obra_id === obraId);
  const dias = diasComPagamento(porObra);
  const diaAtual = dia || dias[0] || "";
  const lista = modo === "dia" ? filtrarPorDia(porObra, diaAtual) : porObra;
  const soma = lista.reduce((s, p) => s + totalPagamento(p.diarias, p.valor_diaria), 0);
  const grupos = agruparPorObra(lista);
  const th = "border border-border bg-muted px-2 py-2 text-left font-semibold whitespace-nowrap";
  const td = "border border-border px-2 py-1.5 whitespace-nowrap";
  const btnModo = (ativo: boolean) =>
    `rounded-md px-4 py-2 text-sm font-semibold ${ativo ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground ring-1 ring-border"}`;
  const chipDia = (ativo: boolean) =>
    `rounded-full px-3 py-1.5 text-sm font-medium ${ativo ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground ring-1 ring-border"}`;
  const vazio = pags.isLoading ? "Carregando…" : modo === "dia" ? "Nenhum pagamento neste dia" : "Nenhum pagamento";
  const baixarPDF = () => {
    try {
      const obra = obras.data?.find((o) => o.id === obraId)?.nome ?? "Todas as obras";
      const data = modo === "dia" ? diaAtual : "";
      const blob = gerarPlanilhaPDF(lista, obra, data);
      void entregarPDF(blob, `mr-pagamentos${data ? `-${data}` : ""}.pdf`).catch(() => toast.error("Não foi possível baixar o PDF"));
    } catch {
      toast.error("Não foi possível gerar o PDF");
    }
  };
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border bg-card p-4 sm:flex">
        <LogoMR className="h-14 w-14 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-extrabold leading-tight">MR Materiais para Construção</p>
          <h1 className="text-sm font-medium text-muted-foreground">Planilha de pagamentos</h1>
        </div>
        <div className="col-span-2 rounded-lg bg-primary px-4 py-2 text-center text-primary-foreground sm:col-span-1">
          <p className="text-xs font-semibold uppercase">{modo === "dia" ? "Dia" : "Data"}</p>
          <p className="text-2xl font-extrabold">{dataBR(modo === "dia" && diaAtual ? diaAtual : new Date().toLocaleDateString("sv-SE"))}</p>
        </div>
      </div>
      <div className="flex justify-end">
        <Button variant="outline" onClick={baixarPDF} disabled={pags.isLoading || pags.isError || obras.isLoading}>
          <Download className="h-4 w-4" /> Baixar PDF
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={modo === "tudo"} onClick={() => setModo("tudo")} className={btnModo(modo === "tudo")}>
          Todos os pagamentos
        </button>
        <button type="button" aria-pressed={modo === "dia"} onClick={() => setModo("dia")} className={btnModo(modo === "dia")}>
          <CalendarDays className="mr-1 inline h-4 w-4" /> Por dia
        </button>
      </div>
      <select aria-label="Filtrar por obra" value={obraId} onChange={(e) => setObraId(e.target.value)}
        className="h-12 w-full max-w-md rounded-md border border-input bg-card px-3 text-base">
        <option value="">Todas as obras</option>
        {obras.data?.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
      </select>
      {modo === "dia" && (
        <div className="space-y-2">
          <div className="space-y-1">
            <Label htmlFor="dia-planilha">Dia</Label>
            <Input id="dia-planilha" type="date" value={diaAtual} onChange={(e) => setDia(e.target.value)}
              className="h-12 max-w-md text-base" />
          </div>
          {dias.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {dias.map((d) => (
                <button key={d} type="button" aria-pressed={d === diaAtual} onClick={() => setDia(d)} className={chipDia(d === diaAtual)}>
                  {dataBR(d)} · {porObra.filter((p) => p.data === d).length}
                </button>
              ))}
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            {diaAtual ? dataBR(diaAtual) : "Sem data"} · {lista.length} pagamento(s) · {brl(soma)}
          </p>
        </div>
      )}
      <div className="overflow-x-auto rounded-md bg-card ring-1 ring-border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              {["Data", "Obra", "Funcionário", "CPF", "Chave PIX", "Banco", "Diárias", "Valor diária", "Total", "Situação", ""].map((h) => (
                <th key={h} className={th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grupos.map((g) => (
              <Fragment key={g.obra}>
                <tr>
                  <td colSpan={11} className="border border-border bg-primary/10 px-2 py-2">
                    <span className="font-bold uppercase text-primary">{g.obra}</span>
                    <span className="ml-2 whitespace-nowrap text-xs text-muted-foreground">
                      {g.pagamentos.length} pagamento(s) · {brl(g.total)}
                    </span>
                  </td>
                </tr>
                {g.pagamentos.map((p) => (
                  <tr key={p.id} className="even:bg-muted/40">
                    <td className={td}>{dataBR(p.data)}</td>
                    <td className={td}>{p.obras?.nome}</td>
                    <td className={td}>{p.nome}</td>
                    <td className={td}>{p.cpf}</td>
                    <td className={td}>{p.chave_pix}</td>
                    <td className={td}>{p.banco}</td>
                    <td className={`${td} text-right`}>
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-xl font-bold">{p.diarias}</span>
                        <EditarDiarias pagamento={p} />
                      </div>
                    </td>
                    <td className={`${td} text-right`}>{brl(p.valor_diaria)}</td>
                    <td className={`${td} text-right font-semibold`}>{brl(totalPagamento(p.diarias, p.valor_diaria))}</td>
                    <td className={td}>
                      <span className={p.pago ? "font-semibold text-success" : "text-muted-foreground"}>{p.pago ? "Pago" : "Pendente"}</span>
                    </td>
                    <td className={td}>
                      <button aria-label={`Apagar pagamento de ${p.nome}`} className="rounded p-1 text-destructive"
                        onClick={() => { if (window.confirm(`Apagar o pagamento de ${p.nome}?`)) apagar.mutate(p.id); }}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </Fragment>
            ))}
            {lista.length === 0 && (
              <tr><td colSpan={11} className={`${td} py-6 text-center text-muted-foreground`}>{vazio}</td></tr>
            )}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={8} className={`${th} text-right`}>{modo === "dia" ? "Total do dia" : "Total"}</td>
              <td className={`${th} text-right`}>{brl(soma)}</td>
              <td colSpan={2} className={th}></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
