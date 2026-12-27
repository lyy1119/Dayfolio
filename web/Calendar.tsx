import { Button, Alert } from "antd";
import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import { useEffect, useState } from "react";
import { api, pad, local, week } from "./model";
export function Calendar({
  day,
  today,
  choose,
  refresh,
}: {
  day: string;
  today: string;
  choose: (day: string) => void;
  refresh: number;
}) {
  const [month, set] = useState(day.slice(0, 7)),
    [dates, list] = useState<string[]>(),
    [error, fail] = useState("");
  const [y, m] = month.split("-").map(Number);
  const first = (new Date(y, m - 1, 1).getDay() + 6) % 7,
    days = new Date(y, m, 0).getDate();
  useEffect(() => {
    set(day.slice(0, 7));
  }, [day]);
  useEffect(() => {
    let live = true;
    list(undefined);
    fail("");
    api<string[]>("month/" + month)
      .then((v) => live && list(v))
      .catch((e) => live && fail(e.message));
    return () => {
      live = false;
    };
  }, [month, refresh]);
  function move(by: number) {
    set(local(new Date(y, m - 1 + by, 1)).slice(0, 7));
  }
  return (
    <aside className="card">
      <div className="row">
        <strong>
          {y} 年 {m} 月
        </strong>
        <div>
          <Button
            type="text"
            aria-label="上个月"
            icon={<LeftOutlined />}
            onClick={() => move(-1)}
          />
          <Button
            size="small"
            onClick={() => {
              set(today.slice(0, 7));
              choose(today);
            }}
          >
            今天
          </Button>
          <Button
            type="text"
            aria-label="下个月"
            icon={<RightOutlined />}
            onClick={() => move(1)}
          />
        </div>
      </div>
      <div className="grid">
        {[...week].map((w) => (
          <small key={w}>{w}</small>
        ))}
        {Array.from({ length: days }, (_, i) => {
          const date = month + "-" + pad(i + 1),
            record = dates?.includes(date);
          return (
            <button
              key={date}
              aria-label={date}
              aria-pressed={date === day}
              aria-current={date === today ? "date" : undefined}
              title={record ? "已有记录" : date}
              style={{ gridColumn: i === 0 ? first + 1 : undefined }}
              className={record ? "filled" : ""}
              onClick={() => choose(date)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      {error && <Alert type="error" title={error} />}
      <div className="legend">
        <span>
          <i />
          有记录
        </span>
        <span>
          <i />
          今天
        </span>
        <span>
          <i />
          已选
        </span>
      </div>
      <div className="scene">
        <div>本月已记录</div>
        <b>{dates?.length ?? "–"}</b> 天
        <svg viewBox="0 0 340 115" aria-hidden="true">
          <circle cx="253" cy="32" r="19" fill="#efbc68" />
          <path
            fill="#cadfcd"
            d="M0 100Q52 79 93 84T189 57T287 52L340 25V115H0"
          />
          <path fill="#95bda8" d="M0 98Q65 61 140 87T258 74T340 47V115H0" />
          <path fill="#518e78" d="M0 114Q95 80 176 98T340 63V115H0" />
          <path fill="#25644f" d="M111 115Q183 90 231 96T340 84V115Z" />
          {[270, 286, 300, 316, 48, 59].map((x, i) => (
            <path
              key={x}
              transform={
                "translate(" +
                x +
                " " +
                (i < 4 ? 98 - i * 3 : 106) +
                ") scale(" +
                (i % 2 ? 0.9 : 0.65) +
                ")"
              }
              fill="#25644f"
              d="M0 -42L-8 -24H-5L-12 -11H-8L-15 0H15L8 -11H12L5 -24H8Z"
            />
          ))}
          <path
            d="M164 38q5 -2 9 3q1 -5 7 -6M189 23q4 0 7 3q2 -4 6 -4"
            fill="none"
            stroke="#477a65"
            strokeWidth="1.5"
          />
        </svg>
      </div>
    </aside>
  );
}
