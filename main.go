package main

import (
	"flag"
	"log"
	"net/http"
	"os"
	"path/filepath"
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
	mux.Handle("/", http.FileServer(http.Dir(w)))
	log.Printf("Dayfolio %s | %s | %s", version, *addr, d)
	s := http.Server{Addr: *addr, Handler: mux, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 30 * time.Second, IdleTimeout: 90 * time.Second}
	log.Fatal(s.ListenAndServe())
}
