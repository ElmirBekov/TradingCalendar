import { PrismaClient } from '@prisma/client'
import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'

const prismaClientSingleton = () => {
  // 1. Создаем пул подключений через драйвер pg, используя ссылку из .env
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  
  // 2. Оборачиваем его в адаптер
  const adapter = new PrismaPg(pool)
  
  // 3. Передаем адаптер в клиент (как и требует Prisma 7)
  return new PrismaClient({ adapter })
}

declare global {
  var prisma: undefined | ReturnType<typeof prismaClientSingleton>
}

export const db = globalThis.prisma ?? prismaClientSingleton()

if (process.env.NODE_ENV !== 'production') globalThis.prisma = db