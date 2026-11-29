Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\lev\.gemini\antigravity\brain\89201a56-1105-4475-bc59-390f790abd7c\panda_studio_icon_large_1795972081062.jpg"
$clientDir = "C:\Users\lev\AppData\Local\Programs\Ekko Studio\resources\webui\dist\client"
$buildDir = "C:\Users\lev\AppData\Local\Programs\Ekko Studio\resources\build"

function Backup-Once([string]$path) {
  $bak = "$path.ekko.bak"
  if ((Test-Path $path) -and -not (Test-Path $bak)) {
    Copy-Item $path $bak -Force
  }
}

foreach ($f in @(
  "$clientDir\logo.png",
  "$clientDir\favicon.ico",
  "$buildDir\icon.png",
  "$buildDir\icon.ico",
  "$buildDir\trayWindows.png"
)) {
  Backup-Once $f
}

# Load source JPG and crop cleanly to the inner squircle (~11.5% margin around all 4 sides)
$src = [System.Drawing.Image]::FromFile($srcPath)
$sw = $src.Width
$sh = $src.Height
$cropMargin = [int]([math]::Round($sw * 0.115))
$cropSize = $sw - ($cropMargin * 2)

function New-SquircleBitmap([int]$size) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear([System.Drawing.Color]::Transparent)

  # Apple macOS squircle-like rounded rect (22.5% corner radius)
  $pad = [float]($size * 0.02)
  $w = [float]($size - $pad * 2)
  $r = [float]($w * 0.225)
  $d = $r * 2.0
  $gp = New-Object System.Drawing.Drawing2D.GraphicsPath
  $gp.AddArc($pad, $pad, $d, $d, 180, 90)
  $gp.AddArc($pad + $w - $d, $pad, $d, $d, 270, 90)
  $gp.AddArc($pad + $w - $d, $pad + $w - $d, $d, $d, 0, 90)
  $gp.AddArc($pad, $pad + $w - $d, $d, $d, 90, 90)
  $gp.CloseFigure()

  $g.SetClip($gp)
  $destRect = New-Object System.Drawing.RectangleF($pad, $pad, $w, $w)
  $srcRect = New-Object System.Drawing.RectangleF($cropMargin, $cropMargin, $cropSize, $cropSize)
  $g.DrawImage($src, $destRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
  $g.ResetClip()

  $gp.Dispose()
  $g.Dispose()
  return $bmp
}

function Save-PngBytes([System.Drawing.Bitmap]$bmp) {
  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
  [byte[]]$bytes = $ms.ToArray()
  $ms.Dispose()
  return ,$bytes
}

function Write-MultiIco([string]$outPath, [int[]]$sizes) {
  $entries = @()
  foreach ($sz in $sizes) {
    $b = New-SquircleBitmap $sz
    $png = Save-PngBytes $b
    $b.Dispose()
    $entries += ,@{ Size = $sz; Data = $png }
  }
  $ms = New-Object System.IO.MemoryStream
  $bw = New-Object System.IO.BinaryWriter($ms)
  # ICONDIR header
  $bw.Write([uint16]0)
  $bw.Write([uint16]1)
  $bw.Write([uint16]$entries.Count)
  $offset = 6 + (16 * $entries.Count)
  foreach ($e in $entries) {
    $dim = if ($e.Size -ge 256) { [byte]0 } else { [byte]$e.Size }
    $bw.Write($dim)
    $bw.Write($dim)
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([uint16]1)
    $bw.Write([uint16]32)
    $bw.Write([uint32]$e.Data.Length)
    $bw.Write([uint32]$offset)
    $offset += $e.Data.Length
  }
  foreach ($e in $entries) {
    [byte[]]$d = $e.Data
    $bw.Write($d, 0, $d.Length)
  }
  $bw.Flush()
  [System.IO.File]::WriteAllBytes($outPath, $ms.ToArray())
  $bw.Dispose()
  $ms.Dispose()
}

# Save 512px PNGs for logo.png & build/icon.png
$bmp512 = New-SquircleBitmap 512
$bmp512.Save("$clientDir\logo.png", [System.Drawing.Imaging.ImageFormat]::Png)
$bmp512.Save("$buildDir\icon.png", [System.Drawing.Imaging.ImageFormat]::Png)
$bmp512.Dispose()

# Save 64px PNG for trayWindows.png
$bmp64 = New-SquircleBitmap 64
$bmp64.Save("$buildDir\trayWindows.png", [System.Drawing.Imaging.ImageFormat]::Png)
$bmp64.Dispose()

# Save crisp multi-size ICOs
Write-MultiIco "$clientDir\favicon.ico" @(16, 32, 48, 64, 256)
Write-MultiIco "$buildDir\icon.ico" @(16, 32, 48, 64, 128, 256)

$src.Dispose()
Write-Output "PANDA_ICONS_BUILT=True"
