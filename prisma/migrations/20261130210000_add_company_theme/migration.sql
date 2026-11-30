-- Cor e fundo da página pública. O padrão (azul + escuro) é o visual de antes:
-- nenhuma empresa existente muda até escolher outro em Configurações.
ALTER TABLE "Company" ADD COLUMN "themeColor" TEXT NOT NULL DEFAULT 'azul';
ALTER TABLE "Company" ADD COLUMN "themeMode" TEXT NOT NULL DEFAULT 'escuro';
