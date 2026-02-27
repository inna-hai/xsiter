module.exports = {
  apps: [{
    name: 'xsiter',
    script: 'node_modules/.bin/next',
    args: 'start -p 3007',
    cwd: '/home/igrois/.openclaw/workspace/xsiter',
    env: {
      NODE_ENV: 'production',
      PORT: 3007,
    },
    autorestart: true,
    max_restarts: 10,
  }]
};
