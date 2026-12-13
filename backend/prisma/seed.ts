import { prisma } from "../src/config/prisma.js";

async function main() {
  // Create non-refundable policy
  const nonRefundable = await prisma.cancellationPolicy.upsert({
    where: {
      name: "Non-refundable",
    },
    update: {},
    create: {
      name: "Non-refundable",
      type: "NON_REFUNDABLE",
      refundConvenienceFee: false,
    },
  });

  // Create flexible cancellation policy
  const flexible = await prisma.cancellationPolicy.upsert({
    where: {
      name: "Flexible Cancellation",
    },
    update: {},
    create: {
      name: "Flexible Cancellation",
      type: "FLEXIBLE",
      refundConvenienceFee: true,
    },
  });

  // Add flexible cancellation rules only once.
  const existingRules = await prisma.cancellationRule.count({
    where: {
      policyId: flexible.id,
    },
  });

  if (existingRules === 0) {
    await prisma.cancellationRule.createMany({
      data: [
        {
          policyId: flexible.id,
          minHoursBefore: 168,
          maxHoursBefore: null,
          refundPercentage: 90,
          minimumFee: 0,
        },
        {
          policyId: flexible.id,
          minHoursBefore: 48,
          maxHoursBefore: 168,
          refundPercentage: 50,
          minimumFee: 0,
        },
        {
          policyId: flexible.id,
          minHoursBefore: 0,
          maxHoursBefore: 48,
          refundPercentage: 25,
          minimumFee: 0,
        },
      ],
    });
  }

  console.log("Cancellation policies initialized successfully.");

  console.log({
    nonRefundable: {
      id: nonRefundable.id,
      name: nonRefundable.name,
      type: nonRefundable.type,
    },
    flexible: {
      id: flexible.id,
      name: flexible.name,
      type: flexible.type,
    },
  });
}

main()
  .catch((error) => {
    console.error("Policy seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });