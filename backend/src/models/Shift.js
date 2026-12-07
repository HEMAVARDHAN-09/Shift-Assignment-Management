const mongoose = require("mongoose");

const shiftSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    startTime: {
      type: Date,
      required: true,
    },
    endTime: {
      type: Date,
      required: true,
      validate: {
        validator(endTime) {
          return !this.startTime || endTime > this.startTime;
        },
        message: "Shift end time must be after its start time.",
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

shiftSchema.index({ startTime: 1 });

module.exports = mongoose.model("Shift", shiftSchema);
