import mongoose from "mongoose";

const JournalSchema = new mongoose.Schema(
    {
        userId: {
            type: String,
            required: true,
            index: true
        },
        ambience: {
            type: String,
            enum: ["forest", "ocean", "mountain"],
            required: true
        },
        text: {
            type: String,
            required: true,
            maxlength: 5000
        },
        emotion: {
            type: String,
            default: null
        },
        keywords: {
            type: [String],
            default: []
        },
        summary: {
            type: String,
            default: null
        },
        isAnalyzed: {
            type: Boolean,
            default: false,
            index: true
        }
    },
    {
        timestamps: true,
        toJSON: {
            transform(_, ret) {
                delete ret.__v;
            }
        }
    }
);

JournalSchema.index({ userId: 1, createdAt: -1 });
JournalSchema.index({ userId: 1, isAnalyzed: 1 }); 

export const JournalModel = mongoose.model("journal", JournalSchema);
