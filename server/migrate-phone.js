const mongoose = require('mongoose');

mongoose.connect('mongodb://mongodb:27017/crm_main?replicaSet=rs0');

const Customer = mongoose.model(
  'Customer',
  new mongoose.Schema(
    {
      phone: mongoose.Schema.Types.Mixed, // tạm thời cho phép mọi kiểu
    },
    { strict: false }
  )
);

async function migrate() {
  const customers = await Customer.find({
    phone: { $exists: true, $ne: null },
  });

  for (const c of customers) {
    if (typeof c.phone === 'string') {
      c.phone = [c.phone];
      await c.save();
    }
  }

  console.log('✅ Migrate phone done');
  process.exit(0);
}

migrate();
