package main

import (
	"bytes"
	"crypto/rand"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"time"
)

type Block struct {
	Vertical bool     `json:"vertical,omitempty"`
	Required bool     `json:"required,omitempty"`
	Content  string   `json:"content,omitempty"`
	Title    string   `json:"title"`
	Kind     string   `json:"kind"`
	Options  []string `json:"options"`
}
type Page struct {
	Rev     string     `json:"rev"`
	Blocks  []Block    `json:"blocks"`
	Answers [][]string `json:"answers"`
}

func initial() Page {
	return Page{"initial", []Block{
		{Title: "今天的状态如何？", Kind: "radio", Options: []string{"很棒", "不错", "一般", "有点累", "低落"}},
		{Title: "今天最值得记录的事", Kind: "text", Options: []string{}},
		{Title: "今天完成了哪些事？", Kind: "check", Options: []string{"学习", "工作", "运动", "阅读", "休息"}},
		{Title: "明天最重要的一件事", Kind: "text", Options: []string{}},
	}, nil}
}
func validBlocks(bs []Block) bool {
	if len(bs) == 0 || len(bs) > 100 {
		return false
	}
	hasInput := false
	for _, b := range bs {
		if b.Vertical && b.Kind != "check" && b.Kind != "radio" {
			return false
		}
		if b.Kind == "note" {
			if b.Required || strings.TrimSpace(b.Content) == "" || b.Options == nil || len(b.Options) > 0 {
				return false
			}
			continue
		}
		hasInput = true
		if b.Content != "" {
			return false
		}
		if strings.TrimSpace(b.Title) == "" || b.Options == nil {
			return false
		}
		switch b.Kind {
		case "text":
			if len(b.Options) != 0 {
				return false
			}
		case "radio", "check", "select":
			if len(b.Options) == 0 {
				return false
			}
		default:
			return false
		}
		seen := map[string]bool{}
		for _, opt := range b.Options {
			s := strings.TrimSpace(opt)
			if s == "" || seen[s] {
				return false
			}
			seen[s] = true
		}
	}
	return hasInput
}
func (p Page) validAnswers() bool {
	if len(p.Answers) != len(p.Blocks) {
		return false
	}
	anyAnswer := false
	for i, b := range p.Blocks {
		a := p.Answers[i]
		if b.Required && (len(a) == 0 || strings.TrimSpace(a[0]) == "") {
			return false
		}
		if a == nil || b.Kind == "note" && len(a) != 0 || b.Kind != "check" && len(a) > 1 {
			return false
		}
		for j, v := range a {
			if b.Kind != "text" && (!slices.Contains(b.Options, v) || slices.Contains(a[:j], v)) {
				return false
			}
			if strings.TrimSpace(v) != "" {
				anyAnswer = true
			}
		}
	}
	return anyAnswer
}
func readPage(path string, template bool) (Page, error) {
	var p Page
	data, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		if template {
			return initial(), nil
		}
		return p, nil
	}
	if err != nil {
		return p, err
	}
	d := json.NewDecoder(bytes.NewReader(data))
	d.DisallowUnknownFields()
	if !json.Valid(data) || d.Decode(&p) != nil || p.Rev == "" || !validBlocks(p.Blocks) || (!template && !p.validAnswers()) || template && p.Answers != nil {
		return Page{}, errors.New("invalid file")
	}
	return p, nil
}
func save(path string, p *Page) error {
	p.Rev = rand.Text()
	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	f, err := os.CreateTemp(dir, ".writing-*")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	enc := json.NewEncoder(f)
	enc.SetIndent("", "  ")
	err = enc.Encode(p)
	if err == nil {
		err = f.Sync()
	}
	closeErr := f.Close()
	if err != nil {
		return err
	}
	if closeErr != nil {
		return closeErr
	}
	return os.Rename(f.Name(), path)
}
func dates(dir, m string) ([]string, error) {
	result := []string{}
	files, err := os.ReadDir(dir)
	if errors.Is(err, os.ErrNotExist) {
		return result, nil
	}
	for _, f := range files {
		if !f.Type().IsRegular() || !strings.HasSuffix(f.Name(), ".json") {
			continue
		}
		date := m + "-" + strings.TrimSuffix(f.Name(), ".json")
		if _, e := time.Parse(time.DateOnly, date); e == nil {
			result = append(result, date)
		}
	}
	return result, err
}
