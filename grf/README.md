# Ragnarok 素材 data.grf

[下載分卷與校驗碼](https://github.com/zaza147a/Survivor/releases/tag/data-grf-v1)

## Windows 還原

1. 在至少有 10 GB 可用空間的磁碟建立空資料夾，將 [Restore-GRF.ps1](https://raw.githubusercontent.com/zaza147a/Survivor/asset/grf/Restore-GRF.ps1) 存入其中。
2. 在該資料夾開啟 PowerShell，執行 `.\Restore-GRF.ps1`。腳本會呼叫 curl.exe 下載缺少的分卷，依序合併並驗證 SHA-256。若已有同名 data.grf，腳本會停止。
3. 看到 Verified 後即可使用 data.grf，三個分卷可自行移除。

## 手動還原

在空資料夾下載同一版的三個分卷，請勿混用其他版本的 RAR 檔。在 Windows 命令提示字元執行以下指令。

```cmd
copy /b data.grf.001+data.grf.002+data.grf.003 data.grf
certutil -hashfile data.grf SHA256
```

原檔大小為 4,916,707,927 位元組，SHA-256 為 `d8017dc72315c3a6bfc8a77044fc13bd186638dd3eb4e38b9d9b392a17eaeecc`。
