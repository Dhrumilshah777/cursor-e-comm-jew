-- AlterEnum
ALTER TYPE "GoldPurity" ADD VALUE IF NOT EXISTS 'KT_9';
ALTER TYPE "GoldPurity" ADD VALUE IF NOT EXISTS 'KT_12';

-- AlterTable
ALTER TABLE "products" ADD COLUMN "fixedPricePaise" INTEGER;
