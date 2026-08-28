module.exports = {
  apps: [{
    name: "doxera-plus",
    script: "node_modules/next/dist/bin/next",
    args: "start -p 3001",
    cwd: ".",
    env: {
      NODE_ENV: "production",
    },
    instances: 1,
    exec_mode: "fork",
    max_memory_restart: "1G",
    error_file: "logs/err.log",
    out_file: "logs/out.log",
    merge_logs: true,
    log_date_format: "YYYY-MM-DD HH:mm:ss",
    autorestart: true,
    watch: false,
  }]
};
