# Đẩy ảnh bìa WebP lên kho R2 (mrthongtin-media/du-an/). Cần wrangler đã đăng nhập Cloudflare.
# Dùng: .\salepro-upload.ps1 -Img <thư mục ảnh do salepro-gen.mjs tạo>
param([Parameter(Mandatory = $true)][string]$Img)
$env:WRANGLER_HIDE_BANNER = 'true'
$ok = 0; $fail = @()
foreach ($f in Get-ChildItem $Img -Filter *.webp) {
  npx --yes wrangler@4 r2 object put "mrthongtin-media/du-an/$($f.Name)" --file "$($f.FullName)" --content-type image/webp --remote *> $null
  if ($LASTEXITCODE -eq 0) { $ok++ } else { $fail += $f.Name }
}
"Đã đẩy: $ok"
"Lỗi: $($fail -join ', ')"
