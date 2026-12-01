/*
*    Copyright [2007-2025] [wisemapping]
*
*   Licensed under WiseMapping Public License, Version 1.0 (the "License").
*   It is basically the Apache License, Version 2.0 (the "License") plus the
*   "powered by wisemapping" text requirement on every single page;
*   you may not use this file except in compliance with the License.
*   You may obtain a copy of the license at
*
*       https://github.com/wisemapping/wisemapping-open-source/blob/main/LICENSE.md
*
*   Unless required by applicable law or agreed to in writing, software
*   distributed under the License is distributed on an "AS IS" BASIS,
*   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
*   See the License for the specific language governing permissions and
*   limitations under the License.
*/
package com.wisemapping.validator;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UserValidatorTest {

    @Test
    void allowsEveryDomainWhenNotConfigured() {
        final UserValidator validator = new UserValidator();
        validator.setAllowedEmailDomains("");
        assertTrue(validator.isAllowedEmailDomain("someone@example.com"));
    }

    @Test
    void restrictsToConfiguredDomains() {
        final UserValidator validator = new UserValidator();
        validator.setAllowedEmailDomains(" msi.com , @Example.org ");
        assertTrue(validator.isAllowedEmailDomain("neo@msi.com"));
        assertTrue(validator.isAllowedEmailDomain("Neo@MSI.COM"));
        assertTrue(validator.isAllowedEmailDomain("a@example.org"));
        assertFalse(validator.isAllowedEmailDomain("neo@gmail.com"));
        assertFalse(validator.isAllowedEmailDomain("neo@sub.msi.com"));
        assertFalse(validator.isAllowedEmailDomain("neo@msi.com.evil.io"));
    }
}
