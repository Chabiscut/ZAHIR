function getValue(name) {
  return process.env[name]?.trim() || null;
}

export function getPaymentInstructions() {
  const instructions = {
    bkash: {
      number: getValue("BKASH_PAYMENT_NUMBER"),
    },
    nagad: {
      number: getValue("NAGAD_PAYMENT_NUMBER"),
    },
    bankTransfer: {
      bankName: getValue("BANK_TRANSFER_BANK_NAME"),
      accountName: getValue("BANK_TRANSFER_ACCOUNT_NAME"),
      accountNumber: getValue("BANK_TRANSFER_ACCOUNT_NUMBER"),
      branch: getValue("BANK_TRANSFER_BRANCH"),
      routingNumber: getValue("BANK_TRANSFER_ROUTING_NUMBER"),
    },
  };

  return {
    ...instructions,
    availability: {
      bkash: Boolean(instructions.bkash.number),
      nagad: Boolean(instructions.nagad.number),
      bank_transfer: Boolean(
        instructions.bankTransfer.bankName
        && instructions.bankTransfer.accountName
        && instructions.bankTransfer.accountNumber
      ),
    },
  };
}

export function isManualPaymentMethod(method) {
  return ["bkash", "nagad", "bank_transfer"].includes(method);
}
