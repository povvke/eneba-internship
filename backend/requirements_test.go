package main

import (
	"reflect"
	"testing"
)

func TestParseRequirements(t *testing.T) {
	cases := []struct {
		name string
		in   string
		want []reqRow
	}{
		{"empty", "", nil},
		{
			"newline separated",
			"Minimum:\nOS: Windows 7\nProcessor: Intel i5\nMemory: 8 GB RAM\nStorage: 80 GB",
			[]reqRow{{"System requirements", "Windows 7"}, {"Processor", "Intel i5"}, {"Memory", "8 GB RAM"}, {"Storage", "80 GB"}},
		},
		{
			"run together, html entity, DirectX®",
			"Minimum:OS: Windows&reg; 10Processor: Ryzen 5DirectX®:9.0Hard Drive:2 GB HD space",
			[]reqRow{{"System requirements", "Windows® 10"}, {"Processor", "Ryzen 5"}, {"DirectX", "9.0"}, {"Storage", "2 GB HD space"}},
		},
		{
			"lead text becomes notes",
			"Minimum:\nRequires a 64-bit processor and operating system\nOS: Windows 7",
			[]reqRow{{"Notes", "Requires a 64-bit processor and operating system"}, {"System requirements", "Windows 7"}},
		},
		{
			"supported os, directx version, video memory",
			"Supported OS: Windows XP DirectX Version: 9.0c Video Memory: 256 MB Video Card: GeForce 6600",
			[]reqRow{{"System requirements", "Windows XP"}, {"DirectX", "9.0c"}, {"Video memory", "256 MB"}, {"Graphics", "GeForce 6600"}},
		},
		{
			"glued words, no space before label",
			"Memory: 2 GB RAMGraphics: GTX 770Hard Drive Space: 8 GB",
			[]reqRow{{"Memory", "2 GB RAM"}, {"Graphics", "GTX 770"}, {"Storage", "8 GB"}},
		},
		{
			"asterisk before colon",
			"OS *: Windows 7(SP1+) and above Processor: i5",
			[]reqRow{{"System requirements", "Windows 7(SP1+) and above"}, {"Processor", "i5"}},
		},
		{
			"no labels at all",
			"Minimum: 1.7 GHz Processor, 512MB RAM, Windows XP",
			[]reqRow{{"Requirements", "1.7 GHz Processor, 512MB RAM, Windows XP"}},
		},
	}
	for _, c := range cases {
		if got := parseRequirements(c.in); !reflect.DeepEqual(got, c.want) {
			t.Errorf("%s:\n got  %#v\n want %#v", c.name, got, c.want)
		}
	}
}

func TestSplitRecommended(t *testing.T) {
	min, rec := splitRecommended("Minimum: 1 GB RAM\nRecommended: 2 GB RAM")
	if min != "Minimum: 1 GB RAM\n" || rec != "Recommended: 2 GB RAM" {
		t.Errorf("got %q / %q", min, rec)
	}
	min, rec = splitRecommended("Minimum: 1 GB RAM")
	if min != "Minimum: 1 GB RAM" || rec != "" {
		t.Errorf("no recommended: got %q / %q", min, rec)
	}
}
