package main

import (
	"flag"
	"io/fs"
	"log"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"strings"
	"time"
)

var version = "dev"

func main() {
	addr := flag.String("addr", "127.0.0.1:8080", "listen address")
	data := flag.String("data", "data", "private directory")
	web := flag.String("web", "web/dist", "public directory")
	flag.Parse()
	d, _ := filepath.Abs(*data)
	w, _ := filepath.Abs(*web)
	if rel, err := filepath.Rel(w, d); err == nil && filepath.IsLocal(rel) {
		log.Fatal("data must be outside web root")
	}
	if err := os.MkdirAll(d, 0700); err != nil {
		log.Fatal(err)
	}
	mux := http.NewServeMux()
	mux.Handle("/api/", newAPI(d))
	mux.Handle("/", webHandler(os.DirFS(w)))
	log.Printf("Dayfolio %s | %s | %s", version, *addr, d)
	s := http.Server{Addr: *addr, Handler: mux, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 30 * time.Second, IdleTimeout: 90 * time.Second}
	log.Fatal(s.ListenAndServe())
}

func webHandler(root fs.FS) http.Handler {
	files := http.FileServerFS(root)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Preserve real files and 404s for missing assets. Only navigations
		// to extensionless client routes can fall back to the application.
		p := r.URL.Path
		if p != "/" && p != "/index.html" {
			navigation := (r.Method == "GET" || r.Method == "HEAD") && strings.Contains(r.Header.Get("Accept"), "text/html")
			if !navigation || path.Ext(p) != "" {
				files.ServeHTTP(w, r)
				return
			}
			if _, err := fs.Stat(root, strings.TrimPrefix(p, "/")); err == nil {
				files.ServeHTTP(w, r)
				return
			}
		}
		data, err := fs.ReadFile(root, "index.html")
		if err != nil {
			http.NotFound(w, r)
			return
		}
		writeIndex(w, r, data)
	})
}
