import {
  Button,
  Input,
  Radio,
  Checkbox,
  Select,
  Segmented,
  Space,
  Popconfirm,
} from "antd";
import {
  ArrowUpOutlined,
  ArrowDownOutlined,
  DeleteOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { Block, kinds } from "./model";
import { lazy, Suspense, memo } from "react";
const Markdown = lazy(() =>
  import("react-markdown").catch(() => ({
    default: ({ children }: { children?: string | null }) => (
      <div style={{ whiteSpace: "pre-wrap" }}>{children}</div>
    ),
  })),
);
export const Note = memo(function Note({ block }: { block: Block }) {
  return (
    <div className="note">
      {block.title.trim() && <div className="noteTitle">{block.title}</div>}
      <Suspense fallback={block.content}>
        <Markdown
          skipHtml
          disallowedElements={["img"]}
          components={{
            a: ({ href, children }) =>
              href ? (
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {children}
                </a>
              ) : (
                <>{children}</>
              ),
          }}
        >
          {block.content}
        </Markdown>
      </Suspense>
    </div>
  );
});
export function Field({
  b,
  value,
  onChange,
}: {
  b: Block;
  value: string[];
  onChange: (a: string[]) => void;
}) {
  const v = value[0],
    single = (x: string) => onChange(x ? [x] : []);
  const layout = b.vertical ? "vertical-options" : undefined;
  switch (b.kind) {
    case "note":
      return <Note block={b} />;
    case "text":
      return (
        <Input.TextArea
          aria-label={b.title}
          autoSize={{ minRows: 3 }}
          placeholder="写下你的想法…"
          value={v || ""}
          onChange={(e) => single(e.target.value)}
        />
      );
    case "select":
      return (
        <Select
          aria-label={b.title}
          allowClear
          style={{ width: "100%" }}
          value={v}
          placeholder="请选择"
          onChange={single}
          options={b.options.map((value) => ({ value, label: value }))}
        />
      );
    case "radio":
      return (
        <Radio.Group
          className={layout}
          value={v}
          optionType="button"
          buttonStyle="solid"
          options={b.options}
          onChange={(e) => single(e.target.value)}
        />
      );
    case "check":
      return (
        <Checkbox.Group
          className={layout}
          options={b.options}
          value={value}
          onChange={onChange}
        />
      );
  }
}
export function Editor({
  blocks,
  set,
}: {
  blocks: Block[];
  set: (b: Block[]) => void;
}) {
  function move(i: number, j: number) {
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
  }
  return (
    <>
      {blocks.map((b, i) => {
        function change(p: Partial<Block>) {
          set(blocks.map((v, j) => (i === j ? { ...v, ...p } : v)));
        }
        return (
          <section key={i}>
            <div className="row">
              <Space>
                <em>{String(i + 1).padStart(2, "0")}</em>
                <Select
                  value={b.kind}
                  style={{ width: 124 }}
                  options={Object.entries(kinds).map(([value, label]) => ({
                    value,
                    label,
                  }))}
                  onChange={(kind) =>
                    change({
                      kind,
                      vertical:
                        kind === "radio" || kind === "check"
                          ? b.vertical
                          : undefined,
                      required: kind === "note" ? false : b.required,
                      content: kind === "note" ? b.content : undefined,
                      options:
                        kind === "text" || kind === "note"
                          ? []
                          : b.options.length
                            ? b.options
                            : ["", ""],
                    })
                  }
                />
              </Space>
              <div>
                <Button
                  type="text"
                  aria-label="上移"
                  disabled={!i}
                  onClick={() => move(i, i - 1)}
                  icon={<ArrowUpOutlined />}
                />
                <Button
                  type="text"
                  aria-label="下移"
                  disabled={i === blocks.length - 1}
                  onClick={() => move(i, i + 1)}
                  icon={<ArrowDownOutlined />}
                />
                <Popconfirm
                  title="从模板移除此块？"
                  onConfirm={() => set(blocks.filter((_, j) => j !== i))}
                >
                  <Button
                    aria-label="移除"
                    disabled={blocks.length === 1}
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                  />
                </Popconfirm>
              </div>
            </div>
            <Input
              placeholder={b.kind === "note" ? "说明标题（可选）" : "题目标题"}
              value={b.title}
              onChange={(e) => change({ title: e.target.value })}
            />
            {b.kind !== "note" && (
              <div className="row option-settings">
                <Checkbox
                  checked={!!b.required}
                  onChange={(e) => change({ required: e.target.checked })}
                >
                  必填
                </Checkbox>
                {(b.kind === "radio" || b.kind === "check") && (
                  <Space>
                    <small>选项排版</small>
                    <Segmented
                      aria-label="选项排版"
                      options={["横向", "竖向"]}
                      value={b.vertical ? "竖向" : "横向"}
                      onChange={(v) => change({ vertical: v === "竖向" })}
                    />
                  </Space>
                )}
              </div>
            )}
            {b.kind === "note" ? (
              <>
                <small>正文支持 Markdown，仅在模板中可编辑</small>
                <Input.TextArea
                  placeholder="输入说明内容"
                  autoSize={{ minRows: 3 }}
                  value={b.content || ""}
                  onChange={(e) => change({ content: e.target.value })}
                />
                {b.content && <Note block={b} />}
              </>
            ) : (
              b.kind !== "text" && (
                <>
                  <small>选项，每行一个</small>
                  <Input.TextArea
                    autoSize={{ minRows: 2 }}
                    value={b.options.join("\n")}
                    onChange={(e) =>
                      change({ options: e.target.value.split("\n") })
                    }
                  />
                </>
              )
            )}
          </section>
        );
      })}
      <Button
        block
        type="dashed"
        icon={<PlusOutlined />}
        onClick={() =>
          set([...blocks, { title: "", kind: "text", options: [] }])
        }
      >
        添加功能块
      </Button>
    </>
  );
}
