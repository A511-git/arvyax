import { BaseValidator } from "../base/base-validator.js";
import { UserSchema } from "./user-schema.js"

class UserValidatorClass extends BaseValidator {
    constructor() {
        super(UserSchema)
    }
    register(userInputs) {
        return this._parse(this.schema.register, userInputs);
    }

    login(userInputs) {
        return this._parse(this.schema.login, userInputs);
    }

    refresh(userInputs) {
        return this._parse(this.schema.refresh, userInputs);
    }

    updatePassword(userInputs) {
        return this._parse(this.schema.updatePassword, userInputs);
    }

    update(userInputs) {
        return this._parse(this.schema.update, userInputs);
    }
}

export const UserValidator = new UserValidatorClass();