#include <stdio.h>
#include <stdlib.h>
#include <string.h>

void handle_input(char *user_input) {
    char buffer[32];
    char *password = "c_hardcoded_secret";
    gets(buffer);
    strcpy(buffer, user_input);
    printf(user_input);
    system(user_input);
}
