CREATE TABLE public.funcionarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  telefone text NOT NULL DEFAULT '',
  cpf text NOT NULL DEFAULT '',
  chave_pix text NOT NULL DEFAULT '',
  banco text NOT NULL DEFAULT '',
  valor_diaria numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.funcionarios TO anon, authenticated;
GRANT ALL ON public.funcionarios TO service_role;
ALTER TABLE public.funcionarios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "acesso compartilhado funcionarios" ON public.funcionarios FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

ALTER TABLE public.pagamentos ADD COLUMN funcionario_id uuid REFERENCES public.funcionarios(id) ON DELETE SET NULL;

INSERT INTO public.funcionarios (nome, telefone, cpf, chave_pix, banco, valor_diaria)
SELECT DISTINCT ON (lower(nome)) nome, telefone, cpf, chave_pix, banco, valor_diaria
FROM public.pagamentos ORDER BY lower(nome), created_at DESC;

UPDATE public.pagamentos p SET funcionario_id = f.id FROM public.funcionarios f WHERE lower(f.nome) = lower(p.nome);