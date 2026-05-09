"use client";

import { useState, useEffect } from "react";
import { getTrades, saveTrade, deleteTrade } from "./actions";
import { UserButton } from "@clerk/nextjs";

// Описываем тип сделки, чтобы TypeScript не ругался
type Trade = {
  id: string;
  day: number;
  month: number;
  year: number;
  type: string;
  asset: string;
  lotSize: string;
  pnl: string;
};

const GaugeChart = ({ percent, label, value }: { percent: number, label: string, value: string | number }) => {
  // Длина дуги для радиуса 40: (PI * R)
  const strokeDasharray = 125.6; 
  const offset = strokeDasharray - (percent / 100) * strokeDasharray;

  return (
    <div className="relative flex flex-col items-center">
      <svg width="180" height="90" viewBox="0 0 100 50">
        {/* Серая подложка */}
        <path 
          d="M 10,45 A 40,40 0 0 1 90,45" 
          fill="none" 
          stroke="#f3f4f6" 
          strokeWidth="8" 
          strokeLinecap="round" 
        />
        {/* Красная зона (база) */}
        <path 
          d="M 10,45 A 40,40 0 0 1 90,45" 
          fill="none" 
          stroke="#fee2e2" 
          strokeWidth="8" 
          strokeLinecap="round" 
        />
        {/* Зеленый прогресс */}
        <path 
          d="M 10,45 A 40,40 0 0 1 90,45" 
          fill="none" 
          stroke="#10b981" 
          strokeWidth="8" 
          strokeLinecap="round" 
          strokeDasharray={strokeDasharray} 
          strokeDashoffset={offset} 
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute bottom-1 text-center">
        <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">{label}</p>
        <p className="text-xl font-black text-gray-900 leading-tight">{value}</p>
      </div>
    </div>
  );
};

export default function Home() {
  // --- СОСТОЯНИЯ (STATES) ---
  const [currentDate, setCurrentDate] = useState(new Date());
  const [trades, setTrades] = useState<Trade[]>([]);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [tradeType, setTradeType] = useState<string>("BUY");
  const [lotSize, setLotSize] = useState("");
  const [pnlResult, setPnlResult] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [asset, setAsset] = useState("XAUUSD");

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Фильтруем сделки за текущий месяц (у тебя это уже может быть)
const currentMonthTrades = trades.filter(t => t.month === month && t.year === year);

// 1. Профит за сегодня
const today = new Date().getDate();
const todayTrades = currentMonthTrades.filter(t => t.day === today);
const todayProfit = todayTrades.reduce((sum, t) => sum + parseFloat(t.pnl), 0);

// Разделяем прибыльные и убыточные сделки
const wins = currentMonthTrades.filter(t => parseFloat(t.pnl) > 0);
const losses = currentMonthTrades.filter(t => parseFloat(t.pnl) < 0);

// 2. Average Win
const avgWin = wins.length > 0 
  ? wins.reduce((sum, t) => sum + parseFloat(t.pnl), 0) / wins.length 
  : 0;

// 3. Average Loss
const avgLoss = losses.length > 0 
  ? losses.reduce((sum, t) => sum + parseFloat(t.pnl), 0) / losses.length 
  : 0;

// Аналитика за ВСЁ время
const allWins = trades.filter(t => parseFloat(t.pnl) > 0);
const allLosses = trades.filter(t => parseFloat(t.pnl) < 0);
const totalProfit = trades.reduce((sum, t) => sum + parseFloat(t.pnl), 0);

// Для диаграммы Profitability
const totalWinRate = trades.length > 0 ? (allWins.length / trades.length) * 100 : 0;

// Расчеты для Short и Long (если в данных есть инфо о типе сделки)
// const shortTrades = trades.filter(t => t.type === 'SELL');
// const longTrades = trades.filter(t => t.type === 'BUY');

// Находим самую прибыльную сделку
const biggestWin = allWins.length > 0 
  ? Math.max(...allWins.map(t => parseFloat(t.pnl))) 
  : 0;

// Находим самую убыточную сделку
const biggestLoss = allLosses.length > 0 
  ? Math.min(...allLosses.map(t => parseFloat(t.pnl))) 
  : 0;

// Находим активы для этих сделок (чтобы знать, на чем заработал/потерял больше всего)
const biggestWinTrade = allWins.find(t => parseFloat(t.pnl) === biggestWin);
const biggestLossTrade = allLosses.find(t => parseFloat(t.pnl) === biggestLoss);


// 4. Win Ratio
const winRatio = currentMonthTrades.length > 0 
  ? (wins.length / currentMonthTrades.length) * 100 
  : 0;

  // --- ЗАГРУЗКА ДАННЫХ ИЗ БАЗЫ ---
  useEffect(() => {
    async function load() {
      setIsLoading(true);
      const data = await getTrades();
      // Преобразуем данные из базы в наш тип (на случай если Prisma вернет чуть иные типы)
      setTrades(data as Trade[]);
      setIsLoading(false);
    }
    load();
  }, []);

  // --- ЛОГИКА КАЛЕНДАРЯ ---
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const shortMonthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  let firstDayOfMonth = new Date(year, month, 1).getDay() - 1;
  if (firstDayOfMonth === -1) firstDayOfMonth = 6;

  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => i);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  // --- ФИЛЬТРАЦИЯ И СТАТИСТИКА ЗА МЕСЯЦ ---
  const monthlyTrades = trades.filter(t => t.month === month && t.year === year);
  const totalPnl = monthlyTrades.reduce((sum, trade) => sum + parseFloat(trade.pnl || "0"), 0);
  const totalTradesCount = monthlyTrades.length;

  // --- ЛОГИКА НЕДЕЛЬНОЙ СТАТИСТИКИ ---
  const weeksData = [];
  const totalRows = Math.ceil((firstDayOfMonth + daysInMonth) / 7);

  for (let row = 0; row < totalRows; row++) {
    const weekStart = new Date(year, month, 1 - firstDayOfMonth + (row * 7));
    const weekEnd = new Date(year, month, 1 - firstDayOfMonth + (row * 7) + 6);

    let weeklyPnl = 0;
    let weekTradeCount = 0;

    trades.forEach(t => {
      const tradeDate = new Date(t.year, t.month, t.day);
      if (tradeDate >= weekStart && tradeDate <= weekEnd) {
        weeklyPnl += parseFloat(t.pnl || "0");
        weekTradeCount++;
      }
    });

    const formatShortDate = (date: Date) => `${shortMonthNames[date.getMonth()]} ${date.getDate()}`;
    weeksData.push({
      label: `Week ${row + 1}`,
      dateRange: `${formatShortDate(weekStart)} - ${formatShortDate(weekEnd)}`,
      pnl: weeklyPnl,
      tradeCount: weekTradeCount
    });
  }

  // --- ФУНКЦИИ ВЗАИМОДЕЙСТВИЯ ---
  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const goToToday = () => setCurrentDate(new Date());

  const openModal = (day: number) => { setSelectedDay(day); resetForm(); };
  const closeModal = () => { setSelectedDay(null); resetForm(); };
  const resetForm = () => { setTradeType("BUY"); setLotSize(""); setPnlResult(""); setEditingId(null); };

  const handleSaveTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDay) return;

    const tradeData = {
      id: editingId || "", // Пусто для новых
      day: selectedDay,
      month,
      year,
      type: tradeType,
      lotSize,
      asset: asset,
      pnl: pnlResult,
    };

    await saveTrade(tradeData); // Отправляем в базу через Action
    const updated = await getTrades(); // Запрашиваем свежие данные
    setTrades(updated as Trade[]);
    resetForm();
  };

  const handleEdit = (trade: Trade) => {
    setTradeType(trade.type);
    setLotSize(trade.lotSize);
    setPnlResult(trade.pnl);
    setEditingId(trade.id);
    setAsset(trade.asset);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Удалить эту сделку?")) {
      await deleteTrade(id);
      const updated = await getTrades();
      setTrades(updated as Trade[]);
      if (editingId === id) resetForm();
    }
  };

  const selectedDayTrades = trades.filter(t => t.day === selectedDay && t.month === month && t.year === year);

  return (
    <div className="min-h-screen bg-gray-50 text-black">

      {/* БЕГУЩАЯ СТРОКА */}
    <div className="bg-black text-white py-2 overflow-hidden border-b border-gray-800 relative shadow-md">
      <div className="animate-marquee whitespace-nowrap flex gap-10">
        {/* Дублируем надпись много раз, чтобы не было пустых мест */}
        {[...Array(10)].map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <span className="text-sm font-black tracking-widest uppercase italic text-yellow-500">
              SNG Academy
            </span>
            <span className="text-gray-600">•</span>
            <span className="text-sm font-bold tracking-widest uppercase italic">
              Master the Market
            </span>
            <span className="text-gray-600">•</span>
          </div>
        ))}
      </div>
    </div>

    <div className="p-4 md:p-8">
      <div className="max-w-[1400px] mx-auto">
        
        {/* Шапка */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <div className="flex items-center gap-4">
            <button onClick={prevMonth} className="p-2 border rounded-lg bg-white hover:bg-gray-100 transition shadow-sm w-10 h-10 font-bold">&lt;</button>
            <h1 className="text-xl font-bold w-44 text-center">{monthNames[month]} {year}</h1>
            <button onClick={nextMonth} className="p-2 border rounded-lg bg-white hover:bg-gray-100 transition shadow-sm w-10 h-10 font-bold">&gt;</button>
            <button onClick={goToToday} className="px-4 py-2 border rounded-lg bg-white hover:bg-gray-100 transition shadow-sm flex items-center gap-2 text-gray-600 font-medium">📅 Today</button>
          </div>
          
        <div className="flex items-center gap-4">
          <div className="bg-white px-4 py-2 rounded-lg shadow-sm text-sm border">
            {monthNames[month]} PnL: <span className={`font-bold ${totalPnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(2)}
            </span> | Trades: {totalTradesCount}
          </div>
          
          {/* Вот наша кнопка профиля и выхода */}
          <div className="bg-white p-1 rounded-full shadow-sm border flex items-center justify-center">
            <UserButton />
          </div>
        </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Календарь */}
          <div className="flex-1">
            <div className="grid grid-cols-7 gap-2 md:gap-4 mb-2 text-center text-xs font-medium text-gray-500">
              <div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div><div>Sun</div>
            </div>

            <div className="grid grid-cols-7 gap-2 md:gap-4">
              {blanks.map((b) => <div key={`b-${b}`} className="h-20 md:h-28"></div>)}
              
              {days.map((day) => {
                const dayTrades = trades.filter(t => t.day === day && t.month === month && t.year === year);
                const dayPnl = dayTrades.reduce((s, t) => s + parseFloat(t.pnl || "0"), 0);
                const isToday = new Date().getDate() === day && new Date().getMonth() === month && new Date().getFullYear() === year;

                let bgColor = "bg-white";
                if (dayTrades.length > 0) bgColor = dayPnl >= 0 ? "bg-[#d1fae5]" : "bg-[#fee2e2]";

return (
  <div 
    key={day} 
    onClick={() => openModal(day)}
    className={`${bgColor} border ${isToday ? 'border-blue-500 border-2' : 'border-gray-200'} 
      rounded-lg p-1 sm:p-2 h-16 sm:h-28 flex flex-col justify-between hover:shadow-md transition-all cursor-pointer`}
  >
    <div className={`font-medium text-[10px] sm:text-sm ${isToday ? 'text-blue-600' : 'text-gray-400'}`}>
      {day}
    </div>

    {dayTrades.length > 0 && (
      <div className="flex flex-col items-end gap-0">
        {/* СЧЕТЧИК СДЕЛОК (серый цвет, как на скрине) */}
        <div className="flex items-center gap-1 text-gray-500 text-[9px] sm:text-[11px] font-medium">
          <span>{dayTrades.length}</span>
          <span className="text-[10px]">⇄</span> {/* Иконка обмена/сделок */}
        </div>

        {/* СУММА PnL */}
        <div className={`font-bold text-[10px] sm:text-sm leading-tight ${dayPnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          ${Math.abs(dayPnl).toFixed(dayPnl % 1 === 0 ? 0 : 2)}
        </div>
      </div>
    )}
  </div>
);
              })}
            </div>
            {/* Блок статистики под календарем */}
<div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-8">
  
  {/* Today's Profit */}
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
    <div className="flex items-center gap-2 text-gray-400 mb-2">
      <span className="text-lg">↗</span>
      <span className="text-sm font-medium">Today's Profit</span>
    </div>
    <div className={`text-2xl font-bold ${todayProfit >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
      {todayProfit >= 0 ? '+' : ''}${todayProfit.toFixed(2)}
    </div>
  </div>

  {/* Average Win */}
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
    <div className="flex items-center gap-2 text-gray-400 mb-2">
      <span className="text-lg">📈</span>
      <span className="text-sm font-medium">Average Win</span>
    </div>
    <div className="text-2xl font-bold text-emerald-500">
      ${avgWin.toFixed(2)}
    </div>
  </div>

  {/* Win Ratio */}
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
    <div className="flex items-center gap-2 text-gray-400 mb-2">
      <span className="text-lg">🎯</span>
      <span className="text-sm font-medium">Win Ratio</span>
    </div>
    <div className="text-2xl font-bold text-gray-800">
      {winRatio.toFixed(1)}%
    </div>
  </div>

  {/* Average Loss */}
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
    <div className="flex items-center gap-2 text-gray-400 mb-2">
      <span className="text-lg">📉</span>
      <span className="text-sm font-medium">Average Loss</span>
    </div>
    <div className="text-2xl font-bold text-red-500">
      {avgLoss !== 0 ? '-' : ''}${Math.abs(avgLoss).toFixed(2)}
    </div>
  </div>

</div>

<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-12 mb-10">
  
  {/* Biggest Win */}
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
    <div>
      <h3 className="font-bold text-gray-800 mb-1 text-sm uppercase tracking-tight">Biggest Win</h3>
      <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-6">Your best record</p>
    </div>
    
    <div className="flex flex-col items-center py-4">
      <div className="text-4xl mb-2">🏆</div>
      <p className="text-3xl font-black text-emerald-500">${biggestWin.toFixed(2)}</p>
      <p className="text-[10px] text-gray-500 mt-2 font-bold bg-gray-50 px-3 py-1 rounded-full border border-gray-100 uppercase tracking-tighter">
        Asset: {biggestWinTrade?.asset || 'N/A'}
      </p>
    </div>

    <div className="mt-8 border-t pt-4 text-center">
       <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Max Potential Realized</p>
    </div>
  </div>

  {/* Overall Profitability (Центральный) */}
  <div className="bg-white p-6 rounded-2xl shadow-lg border-2 border-blue-50 scale-105 z-10 flex flex-col justify-between">
    <div>
      <h3 className="font-bold text-gray-800 mb-1 text-sm uppercase tracking-tight">Overall Profitability</h3>
      <p className="text-[10px] text-blue-400 uppercase tracking-wider mb-6 font-bold text-center">Lifetime Statistics</p>
    </div>

    <GaugeChart percent={totalWinRate} label="Total Trades" value={trades.length} />

    <div className="flex justify-between mt-8 border-t pt-4 text-center px-4">
      <div>
        <p className="text-[10px] text-gray-400 font-bold">{totalWinRate.toFixed(1)}%</p>
        <p className="text-[11px] font-black text-emerald-600 uppercase">Wins: {allWins.length}</p>
      </div>
      <div className="w-px h-8 bg-gray-100"></div> {/* Разделитель */}
      <div>
        <p className="text-[10px] text-gray-400 font-bold">{(100 - totalWinRate).toFixed(1)}%</p>
        <p className="text-[11px] font-black text-red-600 uppercase">Losses: {allLosses.length}</p>
      </div>
    </div>
  </div>

  {/* Biggest Loss */}
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
    <div>
      <h3 className="font-bold text-gray-800 mb-1 text-sm uppercase tracking-tight">Biggest Loss</h3>
      <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-6">Risk Control point</p>
    </div>
    
    <div className="flex flex-col items-center py-4">
      <div className="text-4xl mb-2">⚠️</div>
      <p className="text-3xl font-black text-red-500">-${Math.abs(biggestLoss).toFixed(2)}</p>
      <p className="text-[10px] text-gray-500 mt-2 font-bold bg-gray-50 px-3 py-1 rounded-full border border-gray-100 uppercase tracking-tighter">
        Asset: {biggestLossTrade?.asset || 'N/A'}
      </p>
    </div>

    <div className="mt-8 border-t pt-4 text-center">
       <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Deepest Drawdown</p>
    </div>
  </div>

</div>

          </div>

          {/* Weekly Sidebar */}
          <div className="w-full lg:w-72 shrink-0 flex flex-col gap-4">
            <h2 className="text-gray-500 font-medium mb-2 uppercase text-xs tracking-wider">Weekly Summary</h2>
            {weeksData.map((week, idx) => (
              <div key={idx} className="flex flex-col gap-1 border-b pb-4 last:border-0">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sm">{week.label}</span>
                  <span className="text-[10px] text-gray-400">{week.dateRange}</span>
                </div>
                <div className="flex justify-between items-center mt-1">
                  <span className={`text-sm font-bold ${week.pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {week.pnl >= 0 ? '+' : '-'}${Math.abs(week.pnl).toFixed(2)}
                  </span>
                  <span className="text-xs text-gray-400">{week.tradeCount} trades</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Модальное окно */}
      {selectedDay !== null && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 text-black">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b flex justify-between items-center bg-gray-50">
              <h2 className="text-lg font-bold">{selectedDay} {monthNames[month]}</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-700 text-2xl">&times;</button>
            </div>
            
            <div className="overflow-y-auto p-6 flex flex-col gap-6">
            {/* Список сделок дня */}
            {selectedDayTrades.length > 0 && (
              <div className="flex flex-col gap-2">
                {selectedDayTrades.map(t => (
                  <div key={t.id} className="flex justify-between items-center p-3 border rounded-lg bg-gray-50">
                    <div className="text-sm flex flex-col"> {/* Добавили flex-col для красоты */}
                      <div className="flex items-center gap-2">
                        {/* 1. ДОБАВИЛИ ASSET ЗДЕСЬ */}
                        <span className="font-extrabold text-gray-900">{t.asset}</span>
                        <span className={`font-bold ${t.type === 'BUY' ? 'text-green-600' : 'text-red-600'}`}>
                          {t.type}
                        </span>
                      </div>
                      <span className="text-xs text-gray-500">Lot: {t.lotSize}</span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <span className={`font-bold ${parseFloat(t.pnl) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        ${t.pnl}
                      </span>
                      <div className="flex gap-1 border-l pl-2">
                        <button onClick={() => handleEdit(t)} className="p-1 hover:bg-blue-50 rounded text-blue-500">✏️</button>
                        <button onClick={() => handleDelete(t.id)} className="p-1 hover:bg-red-50 rounded text-red-500">🗑️</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

              {/* Форма */}
              <form onSubmit={handleSaveTrade} className="flex flex-col gap-4">
                <div className="flex gap-2">
                  <button type="button" onClick={() => setTradeType("BUY")} className={`flex-1 py-2 rounded-lg font-bold border transition ${tradeType === "BUY" ? "bg-green-100 border-green-500 text-green-700" : "bg-white text-gray-500"}`}>BUY</button>
                  <button type="button" onClick={() => setTradeType("SELL")} className={`flex-1 py-2 rounded-lg font-bold border transition ${tradeType === "SELL" ? "bg-red-100 border-red-500 text-red-700" : "bg-white text-gray-500"}`}>SELL</button>
                </div>
                <div className="mb-4">
                  <label className="block text-sm text-gray-600 mb-1">Asset</label>
                  <select 
                    value={asset} 
                    onChange={(e) => setAsset(e.target.value)}
                    className="w-full border rounded-lg p-2 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {/* Добавь свои любимые пары/тикеры сюда */}
                    <optgroup label="Forex">
                      <option value="EURUSD">EUR/USD</option>
                      <option value="GBPUSD">GBP/USD</option>
                      <option value="USDJPY">USD/JPY</option>
                      <option value="XAUUSD">Gold (XAU/USD)</option>
                    </optgroup>
                    <optgroup label="Crypto">
                      <option value="BTCUSDT">BTC/USDT</option>
                      <option value="ETHUSDT">ETH/USDT</option>
                      <option value="SOLUSDT">SOL/USDT</option>
                    </optgroup>
                    <optgroup label="Indices / Stocks">
                      <option value="NQ100">Nasdaq 100</option>
                      <option value="SP500">S&P 500</option>
                      <option value="AAPL">Apple</option>
                    </optgroup>
                  </select>
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="text-xs font-bold text-gray-400">Lot Size</label>
                    <input type="number" step="0.01" required value={lotSize} onChange={e => setLotSize(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div className="flex-1">
                    <label className="text-xs font-bold text-gray-400">PnL ($)</label>
                    <input type="number" step="0.01" required value={pnlResult} onChange={e => setPnlResult(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
                <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition shadow-md">
                  {editingId ? "Update Trade" : "Save Trade"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>

    </div>
  );
}