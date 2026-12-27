import {
  Button,
  Input,
  Radio,
  Checkbox,
  Select,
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
  switch (b.kind) {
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
          value={v}
          optionType="button"
          buttonStyle="solid"
          options={b.options}
          onChange={(e) => single(e.target.value)}
        />
      );
    case "check":
      return (
        <Checkbox.Group options={b.options} value={value} onChange={onChange} />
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
                      options:
                        kind === "text"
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
                  title="从模板移除此题？"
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
              placeholder="题目标题"
              value={b.title}
              onChange={(e) => change({ title: e.target.value })}
            />
            {b.kind !== "text" && (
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
        添加题目
      </Button>
    </>
  );
}
