import { BaseValidator } from "../base/base-validator.js";
import { JournalSchema } from "./journal-schema.js";

class JournalValidatorClass extends BaseValidator {
    constructor() {
        super(JournalSchema);
    }

    analyze(userInputs) {
        return this._parse(this.schema.analyze, userInputs);
    }
}

export const JournalValidator = new JournalValidatorClass();