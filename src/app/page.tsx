"use client";


import Image from "next/image";
import "./flipCard.css";
import { useState, useEffect } from "react";
import { db } from "./firebase";
// @ts-ignore
import { ref, set, onValue } from "firebase/database";
import type { Word, WordType } from "./types";

const WORDS = [
  "شمس", "قمر", "بحر", "جبل", "كتاب", "قلم", "سيارة", "شجرة", "هاتف", "كمبيوتر",
  "مفتاح", "باب", "وردة", "نهر", "مدينة", "طائرة", "كرة", "خبز", "ماء", "نار",
  "سمك", "كلب", "قطة", "تفاح", "ذهب"
];

function generateBoard(): Word[] {
  // توزيع الأنواع: 9 لفريق، 8 للثاني، 7 محايد، 1 قاتل
  const types: WordType[] = [
    ...Array(9).fill("red"),
    ...Array(8).fill("blue"),
    ...Array(7).fill("neutral"),
    "assassin"
  ];
  // خلط الأنواع والكلمات
  const shuffledWords = [...WORDS].sort(() => Math.random() - 0.5);
  const shuffledTypes = [...types].sort(() => Math.random() - 0.5);
  return shuffledWords.map((text, i) => ({
    text,
    type: shuffledTypes[i],
    revealed: false
  }));
}

export default function Home() {
  const [board, setBoard] = useState<Word[] | null>(null);
  const [roomId, setRoomId] = useState<string>("");
  const [roomInput, setRoomInput] = useState<string>("");
  const [currentTeam, setCurrentTeam] = useState<'red' | 'blue'>("red");
  const [isSpymaster, setIsSpymaster] = useState(false);
  const [clue, setClue] = useState<{ word: string; count: number } | null>(null);
  const [clueInput, setClueInput] = useState("");
  const [clueCount, setClueCount] = useState(1);
  const [guessesLeft, setGuessesLeft] = useState<number | null>(null);
  const [turnEndMessage, setTurnEndMessage] = useState<string | null>(null);

  // لون الخلفية حسب الفريق
  const bgColor = currentTeam === "red" ? "bg-red-900" : "bg-blue-900"; // خلفية حمراء أو زرقاء حسب الفريق

  // حساب الكلمات المتبقية لكل فريق
  const redLeft = board ? board.filter(w => w.type === "red" && !w.revealed).length : 0;
  const blueLeft = board ? board.filter(w => w.type === "blue" && !w.revealed).length : 0;

  // منطق الفوز/الخسارة
  let winner: 'red' | 'blue' | 'none' | null = null;
  if (board) {
    if (redLeft === 0) winner = 'red';
    else if (blueLeft === 0) winner = 'blue';
    else if (board.some(w => w.type === 'assassin' && w.revealed)) winner = currentTeam === 'red' ? 'blue' : 'red';
  }

  // مزامنة اللوحة مع Firebase
  useEffect(() => {
    if (!roomId) return;
    const boardRef = ref(db, `rooms/${roomId}/board`);
    const unsub = onValue(boardRef, (snapshot: any) => {
      const data = snapshot.val();
      if (data) setBoard(data);
    });
    return () => unsub();
  }, [roomId]);

  // بدء لعبة جديدة ومزامنتها
  function startNewGame() {
    if (!roomId) return;
    const newBoard = generateBoard();
    set(ref(db, `rooms/${roomId}/board`), newBoard);
    setBoard(newBoard);
    setCurrentTeam("red");
    setIsSpymaster(false);
    setClue(null);
    setGuessesLeft(null);
    setTurnEndMessage(null);
  }

  // كشف كلمة ومزامنتها
  function revealWord(i: number) {
    if (!board || !guessesLeft || guessesLeft <= 0 || isSpymaster || winner || !roomId) return;
    if (board[i].revealed) return;
    const updatedBoard = board.map((w, idx) => idx === i ? { ...w, revealed: true } : w);
    set(ref(db, `rooms/${roomId}/board`), updatedBoard);
    setBoard(updatedBoard);
    let endTurn = false;
    let message = "";
    const word = board[i];
    if (word.type === "assassin") {
      endTurn = true;
      message = `كلمة القاتل! انتهى دور الفريق ${currentTeam === "red" ? "الأحمر" : "الأزرق"}`;
    } else if (word.type !== currentTeam) {
      endTurn = true;
      message = `كلمة خاطئة! انتهى دور الفريق ${currentTeam === "red" ? "الأحمر" : "الأزرق"}`;
    } else if (guessesLeft - 1 === 0) {
      endTurn = true;
      message = `انتهت التخمينات! انتهى دور الفريق ${currentTeam === "red" ? "الأحمر" : "الأزرق"}`;
    }
    if (endTurn) {
      setTurnEndMessage(message);
      setTimeout(() => {
        setCurrentTeam(currentTeam === "red" ? "blue" : "red");
        setClue(null);
        setGuessesLeft(null);
        setTurnEndMessage(null);
      }, 2000);
    } else {
      setGuessesLeft(g => g !== null ? g - 1 : null);
    }
  }

  return (
    <main className={`flex min-h-screen flex-col items-center justify-between p-4 md:p-24 transition-colors duration-500 ${bgColor} text-white relative`} style={{
      backgroundImage: `url('/backgrond.svg')`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    }}>
      {/* تم حذف طبقة الخلفية السوداء بناءً على طلب المستخدم */}
      <div className="relative z-10 w-full max-w-4xl mx-auto">
        {/* إدخال رمز الغرفة */}
        <div className="mb-8 flex flex-col md:flex-row gap-4 items-center w-full">
          <input
            type="text"
            placeholder="رمز الغرفة (أي كلمة أو رقم)"
            className="border rounded px-3 py-2 text-base md:text-lg bg-white text-gray-900 placeholder-gray-500 w-full md:w-auto"
            value={roomInput}
            onChange={e => setRoomInput(e.target.value)}
          />
          <button
            className="bg-green-600 text-white px-4 py-2 rounded-lg text-lg hover:bg-green-700 transition"
            onClick={() => setRoomId(roomInput.trim())}
            disabled={!roomInput.trim()}
          >
            دخول الغرفة
          </button>
        </div>
        {!roomId && (
          <div className="mb-8 text-yellow-300 text-lg">أدخل رمز الغرفة ثم اضغط دخول للعب مع أصدقائك في نفس الغرفة</div>
        )}
        <h1 className="text-2xl md:text-4xl font-bold mb-8 text-white text-center">لعبة Codenames</h1>
        <div className="flex flex-col md:flex-row gap-4 mb-8 items-center w-full">
          <button
            className="bg-blue-600 text-white px-6 py-3 rounded-lg text-lg hover:bg-blue-700 transition"
            onClick={startNewGame}
          >
            بدء لعبة جديدة
          </button>
          <button
            className="px-4 py-2 rounded bg-gray-700 text-white"
            onClick={() => setIsSpymaster((v) => !v)}
          >
            {isSpymaster ? "وضع اللاعب" : "وضع القائد"}
          </button>
        </div>
        {!board && (
          <div className="mb-6 text-lg md:text-xl font-semibold">
            اختر الفريق البادئ:
            <div className="flex flex-col md:flex-row gap-4 mt-4 w-full">
              <button
                className={`px-4 py-2 md:px-6 md:py-3 rounded-lg text-base md:text-lg font-semibold ${currentTeam === 'red' ? 'bg-red-600 text-white' : 'bg-gray-600 text-gray-300'}`}
                onClick={() => setCurrentTeam('red')}
              >
                الفريق الأحمر
              </button>
              <button
                className={`px-4 py-2 md:px-6 md:py-3 rounded-lg text-base md:text-lg font-semibold ${currentTeam === 'blue' ? 'bg-blue-600 text-white' : 'bg-gray-600 text-gray-300'}`}
                onClick={() => setCurrentTeam('blue')}
              >
                الفريق الأزرق
              </button>
            </div>
          </div>
        )}
        <div className="mb-6 text-lg md:text-xl font-semibold">
          {isSpymaster && !winner
            ? `دور الفريق ${currentTeam === 'red' ? 'الأحمر' : 'الأزرق'} - القائد يعطي تلميح`
            : !isSpymaster && !winner && clue
              ? `دور الفريق ${currentTeam === 'red' ? 'الأحمر' : 'الأزرق'} - اللاعبون يخمنون`
              : winner
                ? `انتهت الجولة!`
                : null}
        </div>
        {isSpymaster && board && !winner && (
          <form
            className="flex flex-col md:flex-row gap-2 mb-4 items-center w-full"
            onSubmit={e => {
              e.preventDefault();
              if (clueInput.trim() && clueCount > 0) {
                setClue({ word: clueInput.trim(), count: clueCount });
                setGuessesLeft(clueCount + 1); // عدد التخمينات = رقم التلميح + 1
                setClueInput("");
                setClueCount(1);
                setIsSpymaster(false); // التحويل التلقائي لوضع اللاعب
              }
            }}
          >
            <input
              type="text"
              placeholder="التلميح (كلمة واحدة)"
              className="border rounded px-3 py-2 text-base md:text-lg w-full md:w-auto"
              value={clueInput}
              onChange={e => setClueInput(e.target.value)}
              required
              minLength={1}
            />
            <input
              type="number"
              min={1}
              max={9}
              className="border rounded px-2 py-2 w-20 text-base md:text-lg"
              value={clueCount}
              onChange={e => setClueCount(Number(e.target.value))}
              required
            />
            <button
              type="submit"
              className="bg-green-600 text-white px-4 py-2 rounded-lg text-lg hover:bg-green-700 transition"
            >
              إرسال التلميح
            </button>
          </form>
        )}
        {clue && !winner && (
          <div className="mb-4 text-lg md:text-xl font-bold">
            التلميح الحالي: <span className="text-white">{clue.word}</span> (<span className="text-blue-700">{clue.count}</span>)
            {guessesLeft !== null && (
              <span className="ml-4 text-white">التخمينات المتبقية: {guessesLeft}</span>
            )}
          </div>
        )}
        {turnEndMessage && (
          <div className="mb-4 p-3 rounded bg-yellow-200 text-yellow-800 text-base md:text-lg">
            {turnEndMessage}
          </div>
        )}
        {board && (
          <>
            <div className="flex gap-4 md:gap-8 mb-4 text-lg md:text-xl font-bold flex-wrap justify-center">
              <span className="text-red-600">الأحمر: {redLeft}</span>
              <span className="text-blue-600">الأزرق: {blueLeft}</span>
            </div>
            {winner && (
              <>
                <div className={`mb-4 p-2 md:p-4 rounded text-lg md:text-2xl font-bold ${winner === 'red' ? 'bg-red-200 text-red-800' : 'bg-blue-200 text-blue-800'}`}>
                  الفريق الفائز: {winner === 'red' ? 'الأحمر' : 'الأزرق'}
                </div>
                <button
                  className="bg-green-600 text-white px-4 md:px-6 py-2 md:py-3 rounded-lg text-base md:text-lg hover:bg-green-700 transition mb-4"
                  onClick={startNewGame}
                >
                  إعادة اللعب
                </button>
              </>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 md:gap-8 max-w-full md:max-w-5xl mx-auto">
              {board.map((word, i) => {
                // ألوان الوجه الخلفي
                let backColor = "bg-white border-gray-400 text-gray-800";
                if (word.type === "red") backColor = "bg-red-600 border-red-700 text-white";
                else if (word.type === "blue") backColor = "bg-blue-600 border-blue-700 text-white";
                else if (word.type === "assassin") backColor = "bg-gray-800 border-gray-900 text-white";
                else if (word.type === "neutral") backColor = "bg-gray-400 border-gray-500 text-gray-800";

                // الوجه الأمامي دائماً أبيض
                let frontColor = "bg-white border-gray-400 text-gray-800";
                // هل البطاقة مكشوفة أو في وضع القائد؟
                const isFlipped = isSpymaster || word.revealed;
                return (
                  <div
                    key={i}
                    className="perspective-card min-w-[100px] min-h-[70px] md:min-w-[140px] md:min-h-[100px] relative"
                    onClick={() => revealWord(i)}
                    style={{ cursor: (!word.revealed && !isSpymaster && !winner && guessesLeft && guessesLeft > 0) ? "pointer" : "default" }}
                  >
                    <div className={`flip-card-inner transition-transform duration-500 ease-in-out ${isFlipped ? "flipped" : ""}`}
                      style={{ width: "100%", height: "100%" }}>
                      <div className={`flip-card-front border-2 rounded-xl p-4 md:p-8 text-center text-base md:text-xl font-bold shadow-lg flex items-center justify-center ${frontColor}`}
                        style={{ position: "absolute", width: "100%", height: "100%", backfaceVisibility: "hidden" }}>
                        {word.text}
                      </div>
                      <div className={`flip-card-back border-2 rounded-xl p-4 md:p-8 text-center text-base md:text-xl font-bold shadow-lg flex items-center justify-center ${backColor}`}
                        style={{ position: "absolute", width: "100%", height: "100%", backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
                        {word.text}
                      </div>
                    </div>
                    {/* صورة العميل تظهر فوق البطاقة السوداء عند اختيار كلمة القاتل */}
                    {word.revealed && word.type === "assassin" && (
                      <Image src="/agent.png" alt="agent" fill style={{objectFit: "cover", zIndex: 10, borderRadius: "0.75rem"}} />
                    )}
                  </div>
                );
              })}
        </div>
          </>
        )}
      </div>
    </main>
  );
}
