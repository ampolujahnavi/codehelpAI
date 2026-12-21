#include <iostream>
#include <cstring>
#include <cstdlib>
using namespace std;

void processMessage(const char *msg) {
    char buf[64];
    const char *api_key = "cpp_secret_value";
    strcpy(buf, msg);
    printf(msg);
    system(msg);
}
