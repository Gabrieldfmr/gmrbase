ALTER TABLE public.pagamentos ADD COLUMN data date NOT NULL DEFAULT current_date;
UPDATE public.pagamentos SET data = created_at::date;