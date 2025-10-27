import mongoose from "mongoose";

const TodoSchema = new mongoose.Schema(
	{
		title: {
			type: String,
			required: [true, "Title is required"],
			trim: true,
			minlength: [1, "Title must be at least 1 character"],
			maxlength: [200, "Title cannot exceed 200 characters"],
			validate: {
				validator: function (v) {
					return v && v.trim().length > 0;
				},
				message: "Title cannot be empty or only whitespace",
			},
		},
		createdAt: {
			type: Date,
			default: Date.now,
			index: true, // เพิ่ม index สำหรับ query ตาม date
		},
		updatedAt: {
			type: Date,
			default: Date.now,
		},
	},
	{
		// Automatically update updatedAt on save
		timestamps: { updatedAt: "updatedAt" },
		// Optimize JSON output
		toJSON: {
			transform: function (doc, ret) {
				ret.id = ret._id;
				delete ret._id;
				delete ret.__v;
				return ret;
			},
		},
	}
);

// เพิ่ม compound index สำหรับ performance
TodoSchema.index({ createdAt: -1, title: 1 });

export const Todo = mongoose.model("Todo", TodoSchema);
