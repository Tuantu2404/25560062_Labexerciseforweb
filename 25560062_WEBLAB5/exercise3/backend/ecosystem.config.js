module.exports = {
  apps: [
    {
      name: 'weblab5-backend',
      script: 'server.js',
      instances: 4,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
