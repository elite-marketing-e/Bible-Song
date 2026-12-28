# Bible Song Pro - which of these fonts are not on this PC? ASCII only (Windows PowerShell 5.1).
# Usage: powershell -File fonts.ps1 <args.json>   args: { names:[...], outDir }   Writes <outDir>\meta.json.
param([string]$ArgsFile)
$ErrorActionPreference = 'Stop'
$enc = New-Object System.Text.UTF8Encoding($false)
$a = [IO.File]::ReadAllText($ArgsFile, $enc) | ConvertFrom-Json
try {
  # Asking Windows itself (GDI) finds every kind of font, under every name it is known by.
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class BspFonts {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  class LOGFONT {
    public int h, w, esc, ori, weight; public byte it, ul, st, charset, op, cp, q, pf;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string face;
  }
  delegate int Proc(IntPtr lf, IntPtr tm, uint type, IntPtr lp);
  [DllImport("gdi32.dll", CharSet = CharSet.Unicode)] static extern int EnumFontFamiliesEx(IntPtr dc, [In] LOGFONT lf, Proc p, IntPtr lp, uint f);
  [DllImport("gdi32.dll")] static extern IntPtr CreateCompatibleDC(IntPtr dc);
  [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr dc);
  public static bool Has(string name) {
    if (name.Length > 31) return true; // longer than Windows can look up: do not cry wolf
    bool found = false;
    IntPtr dc = CreateCompatibleDC(IntPtr.Zero);
    Proc p = delegate { found = true; return 0; };
    EnumFontFamiliesEx(dc, new LOGFONT { charset = 1, face = name }, p, IntPtr.Zero, 0);
    GC.KeepAlive(p); DeleteDC(dc);
    return found;
  }
}
'@
  $missing = @($a.names | Where-Object { -not [BspFonts]::Has([string]$_) })
  $out = @{ ok = $true; missing = $missing }
} catch { $out = @{ ok = $false; error = $_.Exception.Message } }
[IO.File]::WriteAllText((Join-Path $a.outDir 'meta.json'), ($out | ConvertTo-Json -Depth 4 -Compress), $enc)
