#!/bin/bash
cd /s/Downloads/Downloads/Projects/Packet_analyzer-main
/mingw64/bin/g++ -std=c++17 -O2 -I include \
    -o dpi_engine.exe \
    src/dpi_mt.cpp \
    src/pcap_reader.cpp \
    src/packet_parser.cpp \
    src/sni_extractor.cpp \
    src/types.cpp \
    2> /s/Downloads/Downloads/Projects/Packet_analyzer-main/build_error.txt
echo "Exit: $?"
