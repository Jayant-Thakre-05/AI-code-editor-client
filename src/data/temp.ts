export const templates = {
  javascript:
    'console.log("Hello World");',

  typescript:
    'const msg:string = "Hello World";\nconsole.log(msg);',

  python:
    'print("Hello World")',

  java: `public class Main {
  public static void main(String[] args) {
    System.out.println("Hello World");
  }
}`,

  c: `#include <stdio.h>

int main() {
  printf("Hello World");
  return 0;
}`,

  cpp: `#include <iostream>

int main() {
  std::cout << "Hello World";
  return 0;
}`,

  csharp: `using System;

class Program {
  static void Main() {
    Console.WriteLine("Hello World");
  }
}`,

  go: `package main

import "fmt"

func main() {
  fmt.Println("Hello World")
}`,

  rust: `fn main() {
  println!("Hello World");
}`,

  php: `<?php
echo "Hello World";
?>`,

  ruby: `puts "Hello World"`,

  kotlin: `fun main() {
  println("Hello World")
}`,

  swift: `print("Hello World")`,
};