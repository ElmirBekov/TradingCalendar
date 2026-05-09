"use server"

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { auth } from "@clerk/nextjs/server";

export async function getTrades() {
  try {
    return await db.trade.findMany({
      orderBy: { createdAt: 'desc' }
    });
  } catch (error) {
    console.error("Ошибка при получении сделок:", error);
    return [];
  }
}

export async function saveTrade(data: any) {
  try {
// 1. Достаем ID пользователя
    const { userId } = await auth(); 
    
    // Если пользователя нет (не залогинен) - прерываем
    if (!userId) {
      throw new Error("Пользователь не авторизован");
    }

    console.log("Попытка сохранения данных:", data);

    const tradeData = {
      userId: userId, // <--- ВОТ НАШЕ ПОТЕРЯННОЕ ПОЛЕ!
      day: parseInt(data.day),
      month: parseInt(data.month),
      year: parseInt(data.year),
      type: data.type,
      asset: data.asset,
      lotSize: data.lotSize.toString(),
      pnl: data.pnl.toString(),
    };

    if (data.id && data.id.length > 10) {
      await db.trade.updateMany({
        where: { id: data.id, userId: userId }, // Тут тоже добавляем проверку юзера для безопасности
        data: tradeData
      });
    } else {
      await db.trade.create({
        data: tradeData
      });
    }
    
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("КРИТИЧЕСКАЯ ОШИБКА ПРИ СОХРАНЕНИИ:", error);
    throw new Error("Не удалось сохранить сделку");
  }
}

export async function deleteTrade(id: string) {
  try {
    await db.trade.delete({ where: { id } });
    revalidatePath("/");
  } catch (error) {
    console.error("Ошибка при удалении:", error);
  }
}