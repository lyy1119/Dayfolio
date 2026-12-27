package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestJournal(t *testing.T) {
	dir := t.TempDir()
	app := newAPI(dir)
	call := func(method, url string, body any, status int, out any) {
		t.Helper()
		data, _ := json.Marshal(body)
		r := httptest.NewRequest(method, "/api/"+url, bytes.NewReader(data))
		r.Header.Set("X-Dayfolio", "1")
		w := httptest.NewRecorder()
		app.ServeHTTP(w, r)
		if w.Code != status {
			t.Fatalf("%s %s: got %d %s", method, url, w.Code, w.Body.String())
		}
		if out != nil {
			if e := json.Unmarshal(w.Body.Bytes(), out); e != nil {
				t.Fatal(e)
			}
		}
	}
	var p, config Page
	const day = "day/2024-02-29"
	call("GET", "day/2023-02-29", nil, 400, nil)
	call("GET", day, nil, 200, &p)
	call("GET", "template", nil, 200, &config)
	blocks := []Block{{Title: "text", Kind: "text", Options: []string{}}, {Title: "single", Kind: "radio", Options: []string{"x"}}, {Title: "multi", Kind: "check", Options: []string{"x", "y"}}, {Title: "drop", Kind: "select", Options: []string{"z"}}}
	call("PUT", "template", input{Rev: config.Rev, Blocks: blocks}, 200, &config)
	call("PUT", day, input{Rev: p.Rev}, 409, nil)
	call("GET", day, nil, 200, &p)
	a := input{Rev: p.Rev, Answers: [][]string{{"test"}, {"x"}, {"y", "x"}, {"bad"}}}
	call("PUT", day, a, 400, nil)
	a.Answers[3][0] = "z"
	call("PUT", day, a, 200, &p)
	call("PUT", day, a, 409, nil)
	call("PUT", "template", input{Rev: config.Rev, Blocks: blocks[:1]}, 200, nil)
	app = newAPI(dir)
	call("GET", day, nil, 200, &p)
	if len(p.Blocks) != 4 || p.Answers[3][0] != "z" {
		t.Fatal("lost snapshot")
	}
	var month []string
	call("GET", "month/2024-02", nil, 200, &month)
	if len(month) != 1 || month[0] != "2024-02-29" {
		t.Fatal(month)
	}
	d := input{Rev: p.Rev}
	call("DELETE", day, d, 409, nil)
	var q []int
	call("POST", day+"/challenge", nil, 200, &q)
	call("DELETE", day, d, 400, nil)
	d.Sum = q[0] + q[1]
	if d.Sum > 100 {
		t.Fatal(q)
	}
	call("PUT", day, input{Rev: p.Rev, Answers: p.Answers}, 200, &p)
	call("DELETE", day, d, 409, nil)
	d.Rev = p.Rev
	call("DELETE", day, d, 409, nil)
	call("POST", day+"/challenge", nil, 200, &q)
	d.Sum = q[0] + q[1]
	call("DELETE", day, d, 204, nil)
	call("GET", "month/2024-02", nil, 200, &month)
	if len(month) != 0 {
		t.Fatal(month)
	}
	path := filepath.Join(dir, "2024", "02", "29.json")
	if e := os.WriteFile(path, []byte("broken"), 0600); e != nil {
		t.Fatal(e)
	}
	call("PUT", day, a, 500, nil)
	if v, _ := os.ReadFile(path); string(v) != "broken" {
		t.Fatal("corrupt file overwritten")
	}
}
func TestRejectCrossOriginForm(t *testing.T) {
	w := httptest.NewRecorder()
	newAPI(t.TempDir()).ServeHTTP(w, httptest.NewRequest(http.MethodPost, "/api/day/2024-02-29/challenge", nil))
	if w.Code != 403 {
		t.Fatal(w.Code)
	}
}

func TestNote(t *testing.T) {
	note := Block{Kind: "note", Content: "**说明**", Options: []string{}}
	if validBlocks([]Block{note}) {
		t.Fatal("missing question")
	}
	p := Page{Blocks: []Block{note, initial().Blocks[1]}, Answers: [][]string{{}, {"answer"}}}
	if !validBlocks(p.Blocks) || !p.validAnswers() {
		t.Fatal("valid note rejected")
	}
	p.Answers[0] = []string{"modified"}
	if p.validAnswers() {
		t.Fatal("writable note")
	}
	path := filepath.Join(t.TempDir(), "day.json")
	p.Answers[0] = []string{}
	if err := save(path, &p); err != nil {
		t.Fatal(err)
	}
	old, err := readPage(path, false)
	if err != nil || old.Blocks[0].Content != note.Content {
		t.Fatal("lost note")
	}
}
