import { useMemo, useState } from "react";
import { ArrowRight, Search, TrainFront, X } from "lucide-react";
import type { Station, TrainWithStops } from "@/lib/data";
import { mmMoney, mmNum, mmTime } from "@/lib/mm";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Match = {
  train: TrainWithStops;
  from: TrainWithStops["stops"][number];
  to: TrainWithStops["stops"][number];
};

const TRAIN_COLOR_THEMES = [
  {
    circle: "bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-blue-500/30",
    ring: "ring-blue-300",
    text: "text-blue-700",
    header: "from-blue-600 to-cyan-500",
  },
  {
    circle: "bg-gradient-to-br from-emerald-600 to-teal-500 text-white shadow-emerald-500/30",
    ring: "ring-emerald-300",
    text: "text-emerald-700",
    header: "from-emerald-600 to-teal-500",
  },
  {
    circle: "bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-orange-500/30",
    ring: "ring-amber-300",
    text: "text-orange-700",
    header: "from-amber-500 to-orange-500",
  },
  {
    circle: "bg-gradient-to-br from-purple-600 to-pink-500 text-white shadow-purple-500/30",
    ring: "ring-purple-300",
    text: "text-purple-700",
    header: "from-purple-600 to-pink-500",
  },
  {
    circle: "bg-gradient-to-br from-rose-600 to-red-500 text-white shadow-rose-500/30",
    ring: "ring-rose-300",
    text: "text-rose-700",
    header: "from-rose-600 to-red-500",
  },
  {
    circle: "bg-gradient-to-br from-indigo-600 to-violet-500 text-white shadow-indigo-500/30",
    ring: "ring-indigo-300",
    text: "text-indigo-700",
    header: "from-indigo-600 to-violet-500",
  },
];

function fareBetween(a: number | null, b: number | null) {
  if (b === null || b === undefined) return null;
  return Math.max(0, b - (a ?? 0));
}

function getShortTrainTitle(train: TrainWithStops): string {
  const num = mmNum(train.number);
  if (train.name.includes("အဆန်")) return `${num} အဆန်`;
  if (train.name.includes("အစုန်")) return `${num} အစုန်`;
  return `အမှတ် ${num}`;
}

function getActualDepartTime(train: TrainWithStops): string {
  const firstStop = [...train.stops].sort((a, b) => a.stop_order - b.stop_order)[0];
  const rawTime = firstStop?.depart_time || firstStop?.arrive_time || train.depart_time;
  return mmTime(rawTime);
}

export function ScheduleSection({
  trains,
  stations,
}: {
  trains: TrainWithStops[];
  stations: Station[];
}) {
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");
  const [openTrain, setOpenTrain] = useState<string | null>(null);

  const selectedIndex = useMemo(
    () => trains.findIndex((t) => t.id === openTrain),
    [trains, openTrain]
  );
  const selectedTrain = selectedIndex >= 0 ? trains[selectedIndex] : null;
  const selectedTheme =
    selectedIndex >= 0
      ? TRAIN_COLOR_THEMES[selectedIndex % TRAIN_COLOR_THEMES.length]
      : TRAIN_COLOR_THEMES[0];

  const matches = useMemo<Match[]>(() => {
    if (!from || !to || from === to) return [];
    const out: Match[] = [];
    for (const train of trains) {
      const f = train.stops.find((s) => s.station_name === from && s.stops);
      const t = train.stops.find((s) => s.station_name === to && s.stops);
      if (f && t && f.stop_order < t.stop_order) out.push({ train, from: f, to: t });
    }
    return out;
  }, [from, to, trains]);

  return (
    <div className="space-y-4">
      {/* 1. ခရီးစဉ် ရှာဖွေရန် Card */}
      <div className="rounded-2xl border border-blue-100/80 bg-white/95 p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0b3c78]">
          <Search className="size-4 text-[#0d6efd]" /> ခရီးစဉ် ရှာဖွေရန်
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr]">
          <Select value={from} onValueChange={setFrom}>
            <SelectTrigger className="w-full rounded-xl bg-slate-50/80">
              <SelectValue placeholder="ထွက်ခွာဘူတာ" />
            </SelectTrigger>
            <SelectContent>
              {stations.map((s) => (
                <SelectItem key={s.id} value={s.name}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="hidden items-center justify-center text-muted-foreground sm:flex">
            <ArrowRight className="size-4" />
          </div>
          <Select value={to} onValueChange={setTo}>
            <SelectTrigger className="w-full rounded-xl bg-slate-50/80">
              <SelectValue placeholder="ဆိုက်ရောက်ဘူတာ" />
            </SelectTrigger>
            <SelectContent>
              {stations.map((s) => (
                <SelectItem key={s.id} value={s.name}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {from && to ? (
          <div className="mt-3 space-y-2">
            {matches.length === 0 ? (
              <p className="rounded-xl bg-slate-100 p-3 text-xs text-slate-600">
                ဤဘူတာနှစ်ခုကြား တိုက်ရိုက်ခရီးစဉ် မတွေ့ပါ။
              </p>
            ) : (
              matches.map(({ train, from: f, to: t }) => (
                <div
                  key={train.id}
                  className="rounded-xl border border-blue-200 bg-[#f0f7ff] p-3 text-sm"
                >
                  <div className="font-bold text-[#0b3c78]">{train.name}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span>
                      {f.station_name} <b>{mmTime(f.depart_time ?? f.arrive_time)}</b>
                    </span>
                    <ArrowRight className="size-3.5 text-slate-400" />
                    <span>
                      {t.station_name} <b>{mmTime(t.arrive_time ?? t.depart_time)}</b>
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    <span className="rounded-full bg-[#0d6efd]/15 px-2.5 py-0.5 text-xs font-semibold text-[#0d6efd]">
                      ရိုးရိုး {mmMoney(fareBetween(f.fare_ordinary, t.fare_ordinary))}
                    </span>
                    {train.has_upper_class && t.fare_upper !== null ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        အထက်တန်း {mmMoney(fareBetween(f.fare_upper, t.fare_upper))}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => {
                setFrom("");
                setTo("");
              }}
            >
              <X className="mr-1 size-3.5" /> ရှင်းလင်းရန်
            </Button>
          </div>
        ) : null}
      </div>

      {/* 2. KPay စတိုင် အရောင်စုံ 4-Column ရထားအကွက်များ */}
      <div className="rounded-2xl border border-blue-100/80 bg-white/95 px-3.5 py-4 shadow-sm">
        <div className="mb-4 flex flex-col items-center">
          <h3 className="text-sm font-extrabold text-slate-800">ရထားခရီးစဉ်များ</h3>
          <span className="mt-1 h-1 w-6 rounded-full bg-gradient-to-r from-blue-600 via-emerald-500 to-purple-600" />
        </div>

        <div className="grid grid-cols-4 gap-x-2 gap-y-4 text-center">
          {trains.map((train, idx) => {
            const isSelected = openTrain === train.id;
            const theme = TRAIN_COLOR_THEMES[idx % TRAIN_COLOR_THEMES.length];
            return (
              <button
                key={train.id}
                type="button"
                onClick={() => setOpenTrain(isSelected ? null : train.id)}
                className="group flex flex-col items-center gap-1.5 focus:outline-none"
              >
                <div
                  className={`flex size-12 items-center justify-center rounded-full text-sm font-extrabold shadow-md transition ${
                    theme.circle
                  } ${
                    isSelected
                      ? `ring-4 ${theme.ring} scale-110`
                      : "group-hover:scale-105 group-active:scale-95"
                  }`}
                >
                  {mmNum(train.number)}
                </div>
                <span
                  className={`line-clamp-1 text-[11px] sm:text-xs font-extrabold leading-tight ${theme.text}`}
                >
                  {getShortTrainTitle(train)}
                </span>
                <span className="text-[10px] font-medium text-slate-500">
                  {getActualDepartTime(train)}
                </span>
              </button>
            );
          })}
        </div>

        {/* နှိပ်ရွေးချယ်လိုက်သော ရထား၏ အချိန်ဇယား ဇယားကွက် */}
        {selectedTrain ? (
          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div
              className={`flex items-center justify-between bg-gradient-to-r ${selectedTheme.header} px-3.5 py-2.5 text-white`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <TrainFront className="size-4 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate text-xs sm:text-sm font-bold">{selectedTrain.name}</p>
                  <p className="truncate text-[11px] text-white/90">
                    {selectedTrain.origin} → {selectedTrain.destination} · ထွက်ခွာ{" "}
                    {getActualDepartTime(selectedTrain)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpenTrain(null)}
                aria-label="ပိတ်ရန်"
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-[11px] font-bold text-slate-700">
                  <tr>
                    <th className="px-3 py-2">ဘူတာ</th>
                    <th className="px-2 py-2">ဆိုက်</th>
                    <th className="px-2 py-2">ထွက်</th>
                    <th className="px-2 py-2">ရိုးရိုး</th>
                    {selectedTrain.has_upper_class ? <th className="px-2 py-2">အထက်</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {selectedTrain.stops.map((stop, i) => (
                    <tr
                      key={stop.id}
                      className={
                        !stop.stops
                          ? "bg-slate-100/80 text-slate-400"
                          : i % 2 === 0
                            ? "bg-white"
                            : "bg-slate-50/70"
                      }
                    >
                      <td className="px-3 py-2 font-semibold">
                        <span className="mr-1 text-slate-400">{mmNum(i + 1)}။</span>
                        {stop.station_name}
                        {stop.note ? (
                          <span className="block text-[10px] font-normal text-slate-400">
                            {stop.note}
                          </span>
                        ) : null}
                      </td>
                      {stop.stops ? (
                        <>
                          <td className="px-2 py-2 whitespace-nowrap text-blue-600">
                            {mmTime(stop.arrive_time)}
                          </td>
                          <td className="px-2 py-2 whitespace-nowrap text-slate-700">
                            {mmTime(stop.depart_time)}
                          </td>
                          <td className="px-2 py-2 whitespace-nowrap font-semibold">
                            {stop.fare_ordinary === null
                              ? "—"
                              : mmNum(stop.fare_ordinary.toLocaleString("en-US"))}
                          </td>
                          {selectedTrain.has_upper_class ? (
                            <td className="px-2 py-2 whitespace-nowrap font-semibold text-amber-700">
                              {stop.fare_upper === null
                                ? "—"
                                : mmNum(stop.fare_upper.toLocaleString("en-US"))}
                            </td>
                          ) : null}
                        </>
                      ) : (
                        <td className="px-2 py-2" colSpan={selectedTrain.has_upper_class ? 4 : 3}>
                          ရထား မရပ်ပါ
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
