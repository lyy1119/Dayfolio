import { appPath } from "./paths";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { App, Button, ConfigProvider, Input, Modal, Alert, Spin } from "antd";
import zh from "antd/locale/zh_CN";
import {
  DeleteOutlined,
  FormOutlined,
  SettingOutlined,
  SaveOutlined,
} from "@ant-design/icons";
import { api, local, Page, pad, week } from "./model";
import { Editor, Field } from "./Fields";
import { Calendar } from "./Calendar";
import "./style.css";

function Diary() {
  const { message, modal } = App.useApp();
  const [today, clock] = useState(() => local()),
    [day, date] = useState(today),
    [editing, edit] = useState(false);
  const [page, load] = useState<Page>(),
    [dirty, mark] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [question, ask] = useState<number[]>(),
    [sum, answer] = useState(""),
    [refresh, reload] = useState(0);
  const [monthVersion, updateMonth] = useState(0);
  const path = editing ? "template" : "day/" + day;
  useEffect(() => {
    const timer = setInterval(() => clock(local()), 1000);
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", leave);
    return () => {
      clearInterval(timer);
      window.removeEventListener("beforeunload", leave);
    };
  }, [dirty]);
  useEffect(() => {
    let live = true;
    load(undefined);
    fail("");
    api<Page>(path)
      .then((p) => live && load(p))
      .catch((e) => live && fail(e.message));
    return () => {
      live = false;
    };
  }, [path, refresh]);
  function navigate(to: string, tpl = false) {
    if (busy || (to === day && editing === tpl)) return;
    function proceed() {
      mark(false);
      edit(tpl);
      date(to);
    }
    if (dirty)
      modal.confirm({
        title: "放弃未保存的修改？",
        okText: "放弃修改",
        onOk: proceed,
      });
    else proceed();
  }
  async function run(action: () => Promise<void>) {
    wait(true);
    try {
      await action();
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const [year, m, d] = day.split("-").map(Number);
  const exists = !!page && !page.rev.startsWith("new-");
  const [deleting, setDeleting] = useState(false);
  function challenge(remove: boolean) {
    run(async () => {
      answer("");
      setDeleting(remove);
      ask(
        await api<number[]>(
          path + (remove ? "/challenge" : "/edit-challenge"),
          "POST",
        ),
      );
    });
  }
  function requestSave() {
    if (!page) return;
    if (!editing) {
      const filled = (i: number) => page.answers?.[i]?.some((v) => v.trim());
      const missing = page.blocks.findIndex((b, i) => b.required && !filled(i));
      if (missing >= 0) {
        document
          .getElementById("field-" + missing)
          ?.scrollIntoView({ block: "center", behavior: "smooth" });
        message.warning("请填写「" + page.blocks[missing].title + "」");
        return;
      }
      if (!page.blocks.some((_, i) => filled(i))) {
        message.warning("请至少填写一项");
        return;
      }
    }
    if (editing || exists) challenge(false);
    else save();
  }
  function save(sum?: number) {
    if (!page) return;
    const body = editing
      ? {
          rev: page.rev,
          blocks: page.blocks.map((b) => ({
            ...b,
            title: b.title.trim(),
            options: b.options.map((v) => v.trim()).filter(Boolean),
          })),
        }
      : { rev: page.rev, answers: page.answers };
    run(async () => {
      const saved = await api<Page>(path, "PUT", { ...body, sum });
      ask(undefined);
      load(saved);
      mark(false);
      if (!editing) updateMonth((v) => v + 1);
      message.success(editing ? "模板已保存" : "记录已保存");
    });
  }
  return (
    <>
      <header>
        <nav>
          <div className="brand">
            <img src={appPath("book.svg")} width="36" alt="" />
            Dayfolio
          </div>
          <div className="tabs">
            <button
              className={!editing ? "active" : ""}
              onClick={() => navigate(day)}
            >
              <FormOutlined />
              每日复盘
            </button>
            <button
              className={editing ? "active" : ""}
              onClick={() => navigate(day, true)}
            >
              <SettingOutlined />
              模板管理
            </button>
          </div>
        </nav>
      </header>
      <main className={editing ? "editing" : ""}>
        {!editing && (
          <Calendar
            day={day}
            today={today}
            choose={(v) => navigate(v)}
            refresh={refresh + monthVersion}
          />
        )}
        <article className="card">
          <div className="row">
            <h1>
              {editing ? "复盘模板" : m + " 月 " + d + " 日"}
              {!editing && (
                <small>
                  {year} 年 · 星期
                  {week[(new Date(year, m - 1, d).getDay() + 6) % 7]}
                </small>
              )}
            </h1>
            <span className="state">
              {dirty
                ? "未保存"
                : editing
                  ? "默认模板"
                  : !page
                    ? "载入中"
                    : exists
                      ? "已记录"
                      : "未记录"}
            </span>
          </div>
          {editing && (
            <p>修改只对新建的记录生效，已有记录保留原来的题目和选项。</p>
          )}
          {error ? (
            <Alert
              type="error"
              title={error}
              action={
                <Button onClick={() => reload((v) => v + 1)}>重试</Button>
              }
            />
          ) : !page ? (
            <Spin />
          ) : (
            <>
              <ConfigProvider componentDisabled={busy}>
                {editing ? (
                  <Editor
                    blocks={page.blocks}
                    set={(blocks) => {
                      load({ ...page, blocks });
                      mark(true);
                    }}
                  />
                ) : (
                  page.blocks.map((b, i) => (
                    <section key={i} id={"field-" + i}>
                      {b.kind !== "note" && (
                        <h3>
                          <em>
                            {pad(
                              page.blocks
                                .slice(0, i + 1)
                                .filter((v) => v.kind !== "note").length,
                            )}
                          </em>
                          {b.title}
                          {b.required && <span className="required">必填</span>}
                        </h3>
                      )}
                      <Field
                        b={b}
                        value={page.answers?.[i] || []}
                        onChange={(a) => {
                          const answers = page.blocks.map((_, j) =>
                            i === j ? a : page.answers?.[j] || [],
                          );
                          load({ ...page, answers });
                          mark(true);
                        }}
                      />
                    </section>
                  ))
                )}
              </ConfigProvider>
              <footer>
                {!editing && exists ? (
                  <Button
                    danger
                    type="text"
                    disabled={busy}
                    icon={<DeleteOutlined />}
                    onClick={() => challenge(true)}
                  >
                    删除记录
                  </Button>
                ) : (
                  <span />
                )}
                <Button
                  size="large"
                  loading={busy}
                  disabled={!dirty}
                  type="primary"
                  icon={<SaveOutlined />}
                  onClick={requestSave}
                >
                  {editing ? "保存模板" : "保存记录"}
                </Button>
              </footer>
            </>
          )}
        </article>
      </main>
      <div className="version">
        Dayfolio · {import.meta.env.VITE_APP_VERSION || "dev"}
      </div>
      <Modal
        open={!!question}
        title={
          deleting
            ? "删除 " + day + " 的记录？"
            : editing
              ? "确认修改复盘模板？"
              : "确认修改 " + day + " 的记录？"
        }
        onCancel={() => !busy && ask(undefined)}
        okText={deleting ? "永久删除" : "确认修改"}
        okButtonProps={{ danger: deleting, disabled: !sum }}
        confirmLoading={busy}
        onOk={() =>
          !deleting
            ? save(Number(sum))
            : run(async () => {
                await api(path, "DELETE", { rev: page?.rev, sum: Number(sum) });
                ask(undefined);
                mark(false);
                reload((v) => v + 1);
                message.success("记录已删除");
              })
        }
      >
        <p>
          {deleting
            ? "删除后无法恢复。"
            : editing
              ? "现有记录将保留原模板。"
              : "保存后将覆盖当天的原记录。"}
          请在两分钟内输入计算结果。
        </p>
        <Input
          inputMode="numeric"
          prefix={question?.join(" + ") + " = "}
          value={sum}
          maxLength={3}
          onChange={(e) => answer(e.target.value.replace(/\D/g, ""))}
        />
      </Modal>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <ConfigProvider
    locale={zh}
    theme={{
      token: {
        colorPrimary: "#20694f",
        colorText: "#22392f",
        colorBorder: "#dce4de",
        borderRadius: 9,
        fontSize: 15,
      },
    }}
  >
    <App>
      <Diary />
    </App>
  </ConfigProvider>,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register(appPath("sw.js")).catch(console.warn);
