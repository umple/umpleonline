package config

import (
	"path/filepath"
	"strings"
	"testing"
)

// Model writes go to MODEL_STORE_PATH/<client-chosen id>/, so an example cache
// inside the model store could be overwritten and then served to every user.
func TestDefaultExampleCacheIsOutsideModelStore(t *testing.T) {
	t.Setenv("MODEL_STORE_PATH", "")
	t.Setenv("EXAMPLE_CACHE_PATH", "")

	cfg := Load()
	rel, err := filepath.Rel(cfg.ModelStorePath, cfg.ExampleCachePath)
	if err != nil {
		t.Fatalf("compare paths: %v", err)
	}
	if rel == "." || !strings.HasPrefix(rel, "..") {
		t.Fatalf("example cache %q is inside the model store %q", cfg.ExampleCachePath, cfg.ModelStorePath)
	}
}
