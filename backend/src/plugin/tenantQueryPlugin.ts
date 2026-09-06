import type {Schema} from "mongoose";
import {getTenantId} from "@/lib/asyncStore.js";

export const tenantQueryPlugin = (schema: Schema) => {
    schema.pre("save", function () {
        const tenantId = getTenantId();

        if (this.isNew) {
            this.tenant = tenantId;
        }
    });

    schema.pre("find", function () {
        const tenantId = getTenantId();

        this.where({tenant: tenantId});
    });

    schema.pre("findOne", function () {
        const tenantId = getTenantId();
        this.where({tenant: tenantId});
    });

    schema.pre("findOneAndUpdate", function () {
        const tenantId = getTenantId();
        this.where({tenant: tenantId});
    });

    schema.pre("findOneAndDelete", function () {
        const tenantId = getTenantId();
        this.where({tenant: tenantId});
    });
};
