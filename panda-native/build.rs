fn main() {
    #[cfg(windows)]
    {
        let mut res = winresource::WindowsResource::new();
        res.set_icon("../build/icon.ico");
        res.set("ProductName", "Panda Studio");
        res.set("FileDescription", "Panda Studio Native (Pure Rust)");
        let _ = res.compile();
    }
}
