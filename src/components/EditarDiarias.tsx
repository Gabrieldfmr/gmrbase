import { useId, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { alteracaoDiarias } from "@/lib/diarias";
import { brl, totalPagamento } from "@/lib/pagamentos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type Pagamento = { id: string; nome: string; data: string; diarias: number; valor_diaria: number; pago: boolean };

export function EditarDiarias({ pagamento }: { pagamento: Pagamento }) {
  const qc = useQueryClient();
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const [dias, setDias] = useState(String(pagamento.diarias));
  const [erro, setErro] = useState("");
  const quantidade = Number(dias.replace(",", "."));
  const salvar = useMutation({
    mutationFn: async () => {
      const valores = alteracaoDiarias(dias);
      const { data, error } = await supabase.from("pagamentos").update(valores)
        .eq("id", pagamento.id).select("id").single();
      if (error) throw error;
      if (!data) throw new Error("Pagamento não encontrado");
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["pagamentos"] });
      setAberto(false);
      toast.success("Diárias atualizadas");
    },
    onError: (e) => setErro(e instanceof z.ZodError ? (e.issues[0]?.message ?? "Confira a quantidade") : "Não foi possível salvar as alterações"),
  });
  return (
    <Dialog open={aberto} onOpenChange={(valor) => {
      if (salvar.isPending) return;
      setAberto(valor);
      if (valor) { setDias(String(pagamento.diarias)); setErro(""); }
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" aria-label={`Alterar diárias de ${pagamento.nome}`}>
          <Pencil className="h-4 w-4" /> Alterar diárias
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Conferir e alterar diárias</DialogTitle>
          <DialogDescription>{pagamento.nome} · {pagamento.data.split("-").reverse().join("/")}</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setErro(""); salvar.mutate(); }}>
          <p className="text-sm text-muted-foreground">Registrado: <strong className="text-xl font-bold text-foreground">{pagamento.diarias} diária(s)</strong> × {brl(pagamento.valor_diaria)}</p>
          {pagamento.pago && <p className="text-sm font-medium text-destructive">Este pagamento já foi confirmado como pago.</p>}
          <div className="space-y-2">
            <Label htmlFor={id}>Quantidade de diárias</Label>
            <Input id={id} inputMode="decimal" value={dias} onChange={(e) => setDias(e.target.value)} disabled={salvar.isPending} className="h-12 text-2xl font-bold md:text-2xl" />
          </div>
          <div className="flex items-center justify-between gap-2 rounded-md bg-accent p-4 text-accent-foreground">
            <span>Total atualizado</span>
            <strong className="text-xl">{brl(totalPagamento(Number.isFinite(quantidade) && quantidade > 0 ? quantidade : 0, pagamento.valor_diaria))}</strong>
          </div>
          {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={salvar.isPending} onClick={() => setAberto(false)}>Cancelar</Button>
            <Button type="submit" disabled={salvar.isPending}>{salvar.isPending ? "Salvando…" : "Salvar alterações"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}