package config

import (
	"path/filepath"
	"testing"
)

// Model writes go to MODEL_STORE_PATH/<client-chosen id>/, so an example cache
// inside the model store could be overwritten and then served to every user.
func TestDefaultExampleCacheIsOutsideModelStore(t *testing.T) {
	t.Setenv("MODEL_STORE_PATH", "")
	t.Setenv("EXAMPLE_CACHE_PATH", "")

	cfg := Load()
	if cfg.ExampleCachePath != "/data/example-cache" {
		t.Fatalf("ExampleCachePath = %q, want /data/example-cache", cfg.ExampleCachePath)
	}
	if pathsOverlap(cfg.ModelStorePath, cfg.ExampleCachePath) {
		t.Fatalf("example cache %q overlaps the model store %q", cfg.ExampleCachePath, cfg.ModelStorePath)
	}
}

func TestLoadKeepsSeparateCustomExampleCache(t *testing.T) {
	root := t.TempDir()
	models := filepath.Join(root, "models")
	cache := filepath.Join(root, "models-cache") // shares a string prefix, not a directory
	t.Setenv("MODEL_STORE_PATH", models)
	t.Setenv("EXAMPLE_CACHE_PATH", cache)

	if got := Load().ExampleCachePath; got != cache {
		t.Fatalf("ExampleCachePath = %q, want %q", got, cache)
	}
}

func TestLoadDisablesOverlappingExampleCache(t *testing.T) {
	root := t.TempDir()
	models := filepath.Join(root, "models")

	for _, tc := range []struct {
		name  string
		cache string
	}{
		{"identical", models},
		{"identical with trailing separator", models + string(filepath.Separator)},
		{"cache inside model store", filepath.Join(models, "examples")},
		{"cache deep inside model store", filepath.Join(models, "a", "b")},
		{"unclean path into model store", root + "/other/../models/examples"},
		{"model store inside cache", root},
	} {
		t.Run(tc.name, func(t *testing.T) {
			t.Setenv("MODEL_STORE_PATH", models)
			t.Setenv("EXAMPLE_CACHE_PATH", tc.cache)

			if got := Load().ExampleCachePath; got != "" {
				t.Fatalf("ExampleCachePath = %q, want caching disabled", got)
			}
		})
	}
}

func TestPathWithin(t *testing.T) {
	sep := string(filepath.Separator)
	root := t.TempDir()
	models := filepath.Join(root, "models")

	for _, tc := range []struct {
		name          string
		parent, child string
		want          bool
	}{
		{"identical", models, models, true},
		{"identical after cleaning", models, models + sep + "." + sep, true},
		{"nested", models, filepath.Join(models, "examples"), true},
		{"deeply nested", models, filepath.Join(models, "a", "b", "c"), true},
		// A name starting with ".." is still a child; a string prefix test on
		// the relative path would wrongly call it outside.
		{"child named with leading dots", models, filepath.Join(models, "..cache"), true},
		{"parent of parent", models, root, false},
		{"sibling", models, filepath.Join(root, "example-cache"), false},
		{"sibling sharing a prefix", models, models + "-cache", false},
		{"sibling sharing a prefix and separator", models, models + "..", false},
		{"escapes through dot-dot", models, filepath.Join(models, "..", "example-cache"), false},
		{"relative child of relative parent", filepath.Join("data", "models"), filepath.Join("data", "models", "x"), true},
		{"relative sibling", filepath.Join("data", "models"), filepath.Join("data", "example-cache"), false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			if got := pathWithin(tc.parent, tc.child); got != tc.want {
				t.Fatalf("pathWithin(%q, %q) = %v, want %v", tc.parent, tc.child, got, tc.want)
			}
		})
	}
}

func TestPathsOverlapIsSymmetric(t *testing.T) {
	root := t.TempDir()
	models := filepath.Join(root, "models")
	nested := filepath.Join(models, "examples")
	separate := filepath.Join(root, "example-cache")

	if !pathsOverlap(models, nested) || !pathsOverlap(nested, models) {
		t.Fatalf("nested directories should overlap in both directions")
	}
	if pathsOverlap(models, separate) || pathsOverlap(separate, models) {
		t.Fatalf("separate directories should not overlap")
	}
}
