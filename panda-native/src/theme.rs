use egui::{Color32, CornerRadius, Stroke, Style, Visuals};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum PaletteId {
    BambooInk,
    Midnight,
    SakuraNight,
    JadeMist,
    WarmPaper,
    SakuraDay,
}

impl PaletteId {
    pub const ALL: &'static [PaletteId] = &[
        PaletteId::BambooInk,
        PaletteId::Midnight,
        PaletteId::SakuraNight,
        PaletteId::JadeMist,
        PaletteId::WarmPaper,
        PaletteId::SakuraDay,
    ];

    pub fn label(self) -> &'static str {
        match self {
            PaletteId::BambooInk => "Bamboo Ink",
            PaletteId::Midnight => "Midnight",
            PaletteId::SakuraNight => "Sakura Night",
            PaletteId::JadeMist => "Jade Mist",
            PaletteId::WarmPaper => "Warm Paper",
            PaletteId::SakuraDay => "Sakura Day",
        }
    }

    pub fn is_light(self) -> bool {
        matches!(self, PaletteId::JadeMist | PaletteId::WarmPaper | PaletteId::SakuraDay)
    }

    pub fn is_sakura(self) -> bool {
        matches!(self, PaletteId::SakuraNight | PaletteId::SakuraDay)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum AccentId {
    Bamboo,
    Ink,
    Sakura,
    Amber,
    Glacier,
}

impl AccentId {
    pub const ALL: &'static [AccentId] = &[
        AccentId::Bamboo,
        AccentId::Ink,
        AccentId::Sakura,
        AccentId::Amber,
        AccentId::Glacier,
    ];

    pub fn label(self) -> &'static str {
        match self {
            AccentId::Bamboo => "Bamboo",
            AccentId::Ink => "Ink Mono",
            AccentId::Sakura => "Sakura",
            AccentId::Amber => "Amber",
            AccentId::Glacier => "Glacier",
        }
    }

    pub fn color(self, light: bool) -> Color32 {
        match (self, light) {
            (AccentId::Bamboo, false) => Color32::from_rgb(52, 211, 153),
            (AccentId::Bamboo, true) => Color32::from_rgb(5, 150, 105),
            (AccentId::Ink, false) => Color32::from_rgb(228, 228, 231),
            (AccentId::Ink, true) => Color32::from_rgb(39, 39, 42),
            (AccentId::Sakura, false) => Color32::from_rgb(244, 114, 182),
            (AccentId::Sakura, true) => Color32::from_rgb(219, 39, 119),
            (AccentId::Amber, false) => Color32::from_rgb(245, 158, 11),
            (AccentId::Amber, true) => Color32::from_rgb(217, 119, 6),
            (AccentId::Glacier, false) => Color32::from_rgb(56, 189, 248),
            (AccentId::Glacier, true) => Color32::from_rgb(2, 132, 199),
        }
    }
}

#[derive(Debug, Clone, Copy)]
pub struct ThemeTokens {
    pub bg_main: Color32,
    pub bg_sidebar: Color32,
    pub bg_card: Color32,
    pub bg_user_bubble: Color32,
    pub bg_input: Color32,
    pub border: Color32,
    pub text_primary: Color32,
    pub text_muted: Color32,
    pub accent: Color32,
    pub light: bool,
}

pub fn resolve_tokens(palette: PaletteId, accent: AccentId) -> ThemeTokens {
    let light = palette.is_light();
    let acc = accent.color(light);
    match palette {
        PaletteId::BambooInk => ThemeTokens {
            bg_main: Color32::from_rgb(13, 18, 16),
            bg_sidebar: Color32::from_rgb(9, 13, 11),
            bg_card: Color32::from_rgb(19, 26, 23),
            bg_user_bubble: Color32::from_rgb(22, 46, 37),
            bg_input: Color32::from_rgb(17, 23, 20),
            border: Color32::from_rgba_unmultiplied(150, 200, 178, 34),
            text_primary: Color32::from_rgb(237, 245, 240),
            text_muted: Color32::from_rgb(142, 166, 154),
            accent: acc,
            light,
        },
        PaletteId::Midnight => ThemeTokens {
            bg_main: Color32::from_rgb(12, 12, 15),
            bg_sidebar: Color32::from_rgb(8, 8, 11),
            bg_card: Color32::from_rgb(21, 21, 26),
            bg_user_bubble: Color32::from_rgb(34, 34, 42),
            bg_input: Color32::from_rgb(18, 18, 22),
            border: Color32::from_rgba_unmultiplied(200, 200, 220, 32),
            text_primary: Color32::from_rgb(242, 242, 246),
            text_muted: Color32::from_rgb(146, 146, 160),
            accent: acc,
            light,
        },
        PaletteId::SakuraNight => ThemeTokens {
            bg_main: Color32::from_rgb(20, 12, 18),
            bg_sidebar: Color32::from_rgb(14, 8, 13),
            bg_card: Color32::from_rgb(31, 19, 28),
            bg_user_bubble: Color32::from_rgb(66, 28, 52),
            bg_input: Color32::from_rgb(26, 16, 23),
            border: Color32::from_rgba_unmultiplied(244, 150, 198, 42),
            text_primary: Color32::from_rgb(252, 239, 246),
            text_muted: Color32::from_rgb(184, 146, 168),
            accent: acc,
            light,
        },
        PaletteId::JadeMist => ThemeTokens {
            bg_main: Color32::from_rgb(244, 248, 245),
            bg_sidebar: Color32::from_rgb(233, 241, 236),
            bg_card: Color32::from_rgb(255, 255, 255),
            bg_user_bubble: Color32::from_rgb(220, 244, 233),
            bg_input: Color32::from_rgb(255, 255, 255),
            border: Color32::from_rgba_unmultiplied(20, 48, 36, 30),
            text_primary: Color32::from_rgb(20, 32, 26),
            text_muted: Color32::from_rgb(92, 114, 102),
            accent: acc,
            light,
        },
        PaletteId::WarmPaper => ThemeTokens {
            bg_main: Color32::from_rgb(249, 246, 239),
            bg_sidebar: Color32::from_rgb(239, 233, 222),
            bg_card: Color32::from_rgb(255, 253, 249),
            bg_user_bubble: Color32::from_rgb(248, 232, 206),
            bg_input: Color32::from_rgb(255, 253, 249),
            border: Color32::from_rgba_unmultiplied(80, 62, 38, 30),
            text_primary: Color32::from_rgb(36, 29, 22),
            text_muted: Color32::from_rgb(116, 102, 86),
            accent: acc,
            light,
        },
        PaletteId::SakuraDay => ThemeTokens {
            bg_main: Color32::from_rgb(253, 244, 248),
            bg_sidebar: Color32::from_rgb(247, 232, 240),
            bg_card: Color32::from_rgb(255, 255, 255),
            bg_user_bubble: Color32::from_rgb(252, 226, 239),
            bg_input: Color32::from_rgb(255, 255, 255),
            border: Color32::from_rgba_unmultiplied(180, 68, 120, 34),
            text_primary: Color32::from_rgb(44, 22, 34),
            text_muted: Color32::from_rgb(138, 92, 116),
            accent: acc,
            light,
        },
    }
}

pub fn apply_egui_theme(ctx: &egui::Context, t: ThemeTokens) {
    let mut visuals = if t.light { Visuals::light() } else { Visuals::dark() };
    visuals.panel_fill = t.bg_main;
    visuals.window_fill = t.bg_card;
    visuals.extreme_bg_color = t.bg_input;
    visuals.faint_bg_color = t.bg_sidebar;
    visuals.selection.bg_fill = Color32::from_rgba_unmultiplied(t.accent.r(), t.accent.g(), t.accent.b(), 64);
    visuals.selection.stroke = Stroke::new(1.0, t.accent);
    visuals.widgets.noninteractive.bg_fill = t.bg_card;
    visuals.widgets.noninteractive.fg_stroke = Stroke::new(1.0, t.text_primary);
    visuals.widgets.noninteractive.bg_stroke = Stroke::new(1.0, t.border);
    visuals.widgets.noninteractive.corner_radius = CornerRadius::same(10);
    visuals.widgets.inactive.bg_fill = t.bg_card;
    visuals.widgets.inactive.fg_stroke = Stroke::new(1.0, t.text_primary);
    visuals.widgets.inactive.bg_stroke = Stroke::new(1.0, t.border);
    visuals.widgets.inactive.corner_radius = CornerRadius::same(10);
    visuals.widgets.hovered.bg_fill = Color32::from_rgba_unmultiplied(t.accent.r(), t.accent.g(), t.accent.b(), 28);
    visuals.widgets.hovered.bg_stroke = Stroke::new(1.0, t.accent);
    visuals.widgets.hovered.corner_radius = CornerRadius::same(10);
    visuals.widgets.active.bg_fill = Color32::from_rgba_unmultiplied(t.accent.r(), t.accent.g(), t.accent.b(), 52);
    visuals.widgets.active.bg_stroke = Stroke::new(1.2, t.accent);
    visuals.widgets.active.corner_radius = CornerRadius::same(10);

    let mut style = Style::default();
    style.visuals = visuals;
    style.spacing.item_spacing = egui::vec2(8.0, 8.0);
    style.spacing.button_padding = egui::vec2(10.0, 6.0);
    ctx.set_style(style);
}
