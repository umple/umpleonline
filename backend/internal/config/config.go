// Package config reads the process environment into the settings the server, compiler pool, and proxies share.
// cmd/server/main.go calls Load once at startup.
package config

import (
	"fmt"
	"log"
	"os"
	"path/filepath"
	"strconv"
	"strings"
)

type Config struct {
	Port             int
	UmpleSyncJar     string
	UmplePort        int
	ModelStorePath   string
	ExamplePath      string
	ExampleLibrary   string
	ExampleCachePath string
	ExecutionURL     string
	CollabURL        string
	LSPURL           string
	TaskStorePath    string
	AllowedOrigins   []string
}

func Load() *Config {
	cfg := &Config{
		Port:             getEnvInt("PORT", 3001),
		UmpleSyncJar:     getEnv("UMPLE_SYNC_JAR", "/jars/umplesync.jar"),
		UmplePort:        getEnvInt("UMPLE_PORT", 5555),
		ModelStorePath:   getEnv("MODEL_STORE_PATH", "/data/models"),
		ExamplePath:      getEnv("EXAMPLE_PATH", "/examples"),
		ExampleLibrary:   getEnv("EXAMPLE_LIBRARY_URL", "https://umple.org/umpleonline/umplibrary"),
		ExampleCachePath: getEnv("EXAMPLE_CACHE_PATH", "/data/example-cache"),
		ExecutionURL:     getExecutionURL(),
		CollabURL:        getCollabURL(),
		LSPURL:           getLSPURL(),
		TaskStorePath:    getEnv("TASK_STORE_PATH", "/data/models/tasks"),
		AllowedOrigins:   getOrigins("ALLOWED_ORIGINS", []string{"http://localhost:3100"}),
	}

	// Clients choose model IDs, so anything under MODEL_STORE_PATH can be
	// written by any user. A cache sharing that tree could be overwritten and
	// then served to everyone as a curated example, so it is turned off instead;
	// examples still load from the library and the bundled seed.
	if pathsOverlap(cfg.ModelStorePath, cfg.ExampleCachePath) {
		log.Printf("EXAMPLE_CACHE_PATH %q overlaps MODEL_STORE_PATH %q; example cache disabled", cfg.ExampleCachePath, cfg.ModelStorePath)
		cfg.ExampleCachePath = ""
	}

	return cfg
}

// pathsOverlap reports whether two directories are the same or one contains
// the other. Paths are compared by component after cleaning, so /data/models
// and /data/models-cache are separate. Symlinks are not resolved.
func pathsOverlap(a, b string) bool {
	return pathWithin(a, b) || pathWithin(b, a)
}

// pathWithin reports whether child is parent or lies below it.
func pathWithin(parent, child string) bool {
	parentAbs, err := filepath.Abs(parent)
	if err != nil {
		return true // cannot tell, so assume the worst
	}
	childAbs, err := filepath.Abs(child)
	if err != nil {
		return true
	}

	rel, err := filepath.Rel(parentAbs, childAbs)
	if err != nil {
		return false // e.g. different Windows volumes
	}
	return rel != ".." && !strings.HasPrefix(rel, ".."+string(filepath.Separator))
}

func getExecutionURL() string {
	if v := os.Getenv("EXECUTION_URL"); v != "" {
		return v
	}

	return fmt.Sprintf("http://code-exec:%d", getEnvInt("CODE_EXEC_PORT", 4401))
}

func getCollabURL() string {
	if v := os.Getenv("COLLAB_URL"); v != "" {
		return v
	}

	return fmt.Sprintf("http://collab:%d", getEnvInt("COLLAB_PORT", 3002))
}

func getLSPURL() string {
	if v := os.Getenv("LSP_URL"); v != "" {
		return v
	}

	return fmt.Sprintf("http://lsp-proxy:%d", getEnvInt("LSP_PORT", 9999))
}

func getOrigins(key string, fallback []string) []string {
	if v := os.Getenv(key); v != "" {
		parts := strings.Split(v, ",")
		origins := make([]string, 0, len(parts))
		for _, p := range parts {
			if s := strings.TrimSpace(p); s != "" {
				origins = append(origins, s)
			}
		}
		return origins
	}
	return fallback
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func getEnvInt(key string, fallback int) int {
	if v := os.Getenv(key); v != "" {
		if n, err := strconv.Atoi(v); err == nil {
			return n
		}
	}
	return fallback
}
