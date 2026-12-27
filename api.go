package main

import (
	"encoding/json"
	"io"
	"math/rand/v2"
	"net/http"
	"os"
	"path/filepath"
	"sync"
	"time"
)

type API struct {
	sync.Mutex
	root       string
	challenges map[string]challenge
}
type challenge struct {
	method string
	rev    string
	sum    int
	expiry time.Time
}
type input struct {
	Rev     string     `json:"rev"`
	Blocks  []Block    `json:"blocks"`
	Answers [][]string `json:"answers"`
	Sum     int        `json:"sum"`
}

func newAPI(dir string) http.Handler {
	a := &API{root: dir, challenges: map[string]challenge{}}
	m := http.NewServeMux()
	m.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) { reply(w, map[string]string{"version": version}) })
	m.HandleFunc("GET /api/month/{month}", a.month)
	for _, route := range []string{"GET /api/template", "PUT /api/template", "GET /api/day/{day}", "PUT /api/day/{day}", "POST /api/day/{day}/challenge", "POST /api/day/{day}/edit-challenge", "POST /api/template/edit-challenge", "DELETE /api/day/{day}"} {
		m.HandleFunc(route, a.page)
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		if r.Method != "GET" && r.Header.Get("X-Dayfolio") != "1" {
			http.Error(w, "请求来源无效", 403)
			return
		}
		m.ServeHTTP(w, r)
	})
}
func reply(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(v)
}
func (a *API) month(w http.ResponseWriter, r *http.Request) {
	m := r.PathValue("month")
	t, e := time.Parse("2006-01", m)
	if e != nil {
		http.Error(w, "月份无效", 400)
		return
	}
	list, e := dates(filepath.Join(a.root, t.Format("2006/01")), m)
	if e != nil {
		http.Error(w, "无法读取月历", 500)
		return
	}
	reply(w, list)
}
func (a *API) page(w http.ResponseWriter, r *http.Request) {
	day := r.PathValue("day")
	tpl := day == ""
	base := filepath.Join(a.root, "template.json")
	path := base
	if !tpl {
		t, e := time.Parse(time.DateOnly, day)
		if e != nil {
			http.Error(w, "日期无效", 400)
			return
		}
		path = filepath.Join(a.root, t.Format("2006/01/02")+".json")
	}
	var in input
	if r.Method != "GET" && r.Method != "POST" {
		dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 8<<20))
		dec.DisallowUnknownFields()
		if dec.Decode(&in) != nil || dec.Decode(new(any)) != io.EOF {
			http.Error(w, "请求格式无效或超过 8 MiB", 400)
			return
		}
	}
	a.Lock()
	defer a.Unlock()
	p, e := readPage(path, tpl)
	if e == nil && p.Rev == "" {
		var template Page
		template, e = readPage(base, true)
		p.Blocks = template.Blocks
		p.Rev = "new-" + template.Rev
	}
	if e != nil {
		http.Error(w, "文件读取失败，请检查权限或 JSON 内容", 500)
		return
	}
	switch r.Method {
	case "GET":
		reply(w, p)
		return
	case "POST":
		if !tpl && p.Answers == nil {
			http.Error(w, "记录不存在", 404)
			return
		}
		x, y := 1+rand.IntN(50), 1+rand.IntN(50)
		method := "PUT"
		if r.Pattern == "POST /api/day/{day}/challenge" {
			method = "DELETE"
		}
		a.challenges[day] = challenge{method, p.Rev, x + y, time.Now().Add(2 * time.Minute)}
		reply(w, []int{x, y})
		return
	}
	if p.Rev != in.Rev {
		http.Error(w, "内容已在其他页面更新，请刷新后重试", 409)
		return
	}
	if tpl || p.Answers != nil || r.Method == "DELETE" {
		c := a.challenges[day]
		if c.method != r.Method || c.rev != p.Rev || time.Now().After(c.expiry) {
			http.Error(w, "确认已失效，请取消后重新发起操作", 409)
			return
		}
		if c.sum != in.Sum {
			http.Error(w, "计算结果有误，请重试", 400)
			return
		}
	}
	if r.Method == "DELETE" {
		delete(a.challenges, day)
		if os.Remove(path) != nil {
			http.Error(w, "删除失败", 500)
			return
		}
		w.WriteHeader(204)
		return
	}
	if tpl {
		if !validBlocks(in.Blocks) {
			http.Error(w, "最多 100 个块，至少一道可填写的问题。请检查题目标题、选项和说明正文", 400)
			return
		}
		p.Blocks = in.Blocks
	} else {
		p.Answers = in.Answers
		if !p.validAnswers() {
			http.Error(w, "请完成所有必填项，至少填写一项并检查选项", 400)
			return
		}
	}
	if save(path, &p) != nil {
		http.Error(w, "写入失败，请检查磁盘和权限", 500)
		return
	}
	delete(a.challenges, day)
	reply(w, p)
}
