param(
  [Parameter(Mandatory = $true)]
  [string]$WebhookSecret,
  [ValidateSet('firing', 'resolved')]
  [string]$State = 'firing'
)

$endpoint = 'https://hznrctgcrlrgbhjenlsx.supabase.co/functions/v1/grafana-ingest'
$nowIso = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')

$payload = @{
  status = $State
  alerts = @(
    @{
      status = $State
      fingerprint = 'qa-test-security-001'
      startsAt = $nowIso
      labels = @{
        alertname = 'WafBruteForceSpike'
        service = 'Keamanan'
        severity = 'critical'
        instance = 'waf-edge-01'
      }
      annotations = @{
        summary = 'Lonjakan serangan brute-force terdeteksi di WAF'
        description = 'Pengujian alert kategori Keamanan dari dashboard QA Grafana.'
      }
    },
    @{
      status = $State
      fingerprint = 'qa-test-network-002'
      startsAt = $nowIso
      labels = @{
        alertname = 'HighDnsPacketLoss'
        service = 'Jaringan'
        severity = 'high'
        instance = 'coredns-node-02'
      }
      annotations = @{
        summary = 'Packet loss jaringan antar zona meningkat ke 4.2%'
        description = 'Pengujian alert kategori Jaringan dari dashboard QA Grafana.'
      }
    },
    @{
      status = $State
      fingerprint = 'qa-test-webapp-003'
      startsAt = $nowIso
      labels = @{
        alertname = 'FrontendLcpDegraded'
        service = 'Aplikasi Web'
        severity = 'medium'
        instance = 'web-prod-01'
      }
      annotations = @{
        summary = 'Waktu muat halaman Aplikasi Web melambat > 3.5 detik'
        description = 'Pengujian alert kategori Aplikasi Web dari dashboard QA Grafana.'
      }
    }
  )
} | ConvertTo-Json -Depth 6 -Compress

$tempJson = [System.IO.Path]::GetTempFileName()
[System.IO.File]::WriteAllText($tempJson, $payload, [System.Text.UTF8Encoding]::new($false))

try {
  $result = & curl.exe -4 -sS -X POST $endpoint `
    -H "Content-Type: application/json" `
    -H "x-grafana-webhook-secret: $WebhookSecret" `
    --data-binary "@$tempJson"
  Write-Host "Hasil ($State): $result"
} finally {
  Remove-Item -Path $tempJson -Force -ErrorAction SilentlyContinue
}
